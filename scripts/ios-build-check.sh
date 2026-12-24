#!/usr/bin/env bash
# 아이폰 빌드를 맥에 맡기고(.github/workflows/ios-simulator-build.yml) 끝날 때까지 기다린다.
#
# GitHub는 무료 맥 컴퓨터가 모자라면 15분 동안 배정해 보다가 작업을 시작도 못 한 채 취소한다.
#   (기록에는 "The job was not acquired by Runner of type hosted even after multiple attempts")
# 그때는 앱 문제가 아니므로 맥 종류를 바꿔 가며 다시 맡기고, 진짜 빌드 오류면 바로 실패로 끝낸다.
#
# 필요한 것: gh, jq, GH_TOKEN(actions: write, checks: read), GITHUB_REPOSITORY, REF_NAME, SHA
set -uo pipefail

workflow=ios-simulator-build.yml
# 둘 다 공개 저장소 무료 표준 러너. 모자란 쪽은 애플 칩 맥(macos-latest)이라 인텔 맥을 먼저 부름
# (2026-12-24 같은 시각에 인텔 3초, 애플 칩 5분 대기). 시뮬레이터 컴파일이라 결과는 같음
runners=(macos-26-intel macos-latest)
max_tries=${IOS_MAX_TRIES:-10}            # 15분씩 10번 + 쉬는 시간 = 3시간 남짓
pause=${IOS_PAUSE:-600}                   # 두 종류를 다 못 받으면 쉬었다가
poll=${IOS_POLL:-30}
queue_limit=${IOS_QUEUE_LIMIT:-1500}      # 25분 넘게 대기로 멈춰 있으면 포기하고 새로 맡김
run_file=${IOS_RUN_FILE:-${RUNNER_TEMP:-/tmp}/ios-run-id}
api=repos/$GITHUB_REPOSITORY/actions
summary=${GITHUB_STEP_SUMMARY:-/dev/null}

say() { echo "$*"; echo "- $*" >> "$summary"; }

dispatch() { # $1 = 맥 종류 → 실행 번호
  local ref out
  # 기다리는 동안 PR이 합쳐져 브랜치가 지워졌으면 기본 브랜치의 작업 파일로 같은 커밋을 빌드
  for ref in "$REF_NAME" "${DEFAULT_BRANCH:-main}"; do
    out=$(gh api -X POST "$api/workflows/$workflow/dispatches" -f ref="$ref" -F return_run_details=true \
      -f "inputs[runner]=$1" -f "inputs[sha]=$SHA" 2>&1) && {
      jq -er .workflow_run_id <<<"$out" 2>/dev/null && return 0
    }
    echo "맡기기 실패($ref): $out" >&2
  done
  return 1
}

# 배정을 못 받은 것인지: 맥이 한 번도 안 붙었고 GitHub가 남긴 메모가 배정 실패·서버 오류
no_mac() { # $1 = 작업 번호
  local n
  for n in 1 2 3; do # 메모가 조금 늦게 붙을 수 있음
    gh api "repos/$GITHUB_REPOSITORY/check-runs/$1/annotations" --jq '.[].message' 2>/dev/null |
      grep -iE 'not acquired by runner|internal server error' >/dev/null && return 0
    sleep "$poll"
  done
  return 1
}

for ((try = 1; try <= max_tries; try++)); do
  runner=${runners[(try - 1) % ${#runners[@]}]}
  if ! run=$(dispatch "$runner"); then
    say "${try}번째: GitHub가 요청을 받지 않음, 다시 시도"
    sleep "$poll"; continue
  fi
  echo "$run" > "$run_file"
  url="${GITHUB_SERVER_URL:-https://github.com}/$GITHUB_REPOSITORY/actions/runs/$run"
  echo "${try}번째: $runner 에 맡김 $url"

  started=$SECONDS; retry=
  while :; do
    sleep "$poll"
    job=$(gh api "$api/runs/$run/jobs" --jq '.jobs[0] // {}' 2>/dev/null) || continue
    IFS=$'\t' read -r id status conclusion steps < <(
      jq -r '[.id // 0, .status // "queued", .conclusion // "-", (.steps // [] | length)] | @tsv' <<<"$job")

    if [ "$status" != completed ]; then
      if [ "$status" != in_progress ] && [ $((SECONDS - started)) -ge "$queue_limit" ]; then
        gh api -X POST "$api/runs/$run/cancel" >/dev/null 2>&1
        retry="대기열에서 멈춤"; break
      fi
      continue
    fi
    if [ "$conclusion" = success ]; then
      say "아이폰 빌드 통과 (${try}번째, $runner): $url"
      exit 0
    fi
    if [ "$steps" -eq 0 ] && no_mac "$id"; then retry="맥 컴퓨터를 배정받지 못함"; break; fi

    if [ "$steps" -eq 0 ]; then
      say "아이폰 빌드가 시작 전에 끝남($conclusion): $url"
      echo "::error::아이폰 빌드가 시작하기 전에 ${conclusion} 됨. 누가 멈췄거나 GitHub 쪽 다른 이유. $url"
    else
      failed=$(jq -r '[.steps[] | select(.conclusion == "failure" or .conclusion == "cancelled") | .name] | first // "?"' <<<"$job")
      gh api "$api/jobs/$id/logs" 2>/dev/null | tail -n 80
      say "아이폰 빌드 오류, 앱 쪽을 봐야 함(단계: $failed): $url"
      echo "::error::아이폰 빌드 오류(단계: $failed). $url"
    fi
    exit 1
  done

  say "${try}번째: $runner, $retry"
  if [ "$try" -lt "$max_tries" ] && [ $((try % ${#runners[@]})) -eq 0 ]; then sleep "$pause"; fi
done

say "GitHub 맥 컴퓨터를 ${max_tries}번 모두 배정받지 못해 확인하지 못함 (앱 오류 아님)"
echo "::error::GitHub 맥 컴퓨터가 모자라 아이폰 빌드를 확인하지 못함. 앱 오류는 아니니 나중에 다시 돌리면 됨"
exit 1
