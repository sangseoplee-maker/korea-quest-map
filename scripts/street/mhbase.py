"""사람 바탕 몸(MakeHuman/MPFB2 기본 몸과 변형 자료, CC0 1.0)을 읽어 얼굴·손을 만드는 도구.
자료는 저장소에 넣지 않음: `pip download --no-deps anny==0.6.2`로 받은 wheel을 풀어 그 안 anny/data 폴더를 MH_DATA로 알려 줌
(그 안의 mpfb2/ 와 faceunits01/ 은 CC0 1.0, 자세히는 mpfb2/LICENSE.md)."""
import gzip, json, os
import numpy as np

D = os.environ.get("MH_DATA", "/tmp/anny/data")


class Base:
    def __init__(self):
        V, UV, self.groups, self.quads, self.quv, self.qg = [], [], {}, [], [], []
        g = None
        for l in open(os.path.join(D, "mpfb2/3dobjs/base.obj")):
            s = l.split()
            if not s:
                continue
            if s[0] == "v":
                V.append([float(a) for a in s[1:4]])
            elif s[0] == "vt":
                UV.append([float(a) for a in s[1:3]])
            elif s[0] in "go":
                g = s[1]
                self.groups.setdefault(g, [])
            elif s[0] == "f":
                c = [a.split("/") for a in s[1:]]
                self.groups[g].append(len(self.quads))
                self.quads.append([int(a[0]) - 1 for a in c])
                self.quv.append([int(a[1]) - 1 if len(a) > 1 and a[1] else 0 for a in c])
        self.V0 = np.array(V) * 0.1  # dm → m
        self.UV = np.array(UV)

    def target(self, name):
        """변형 하나 → (번호, 옮김 m)"""
        i, d = [], []
        with gzip.open(os.path.join(D, "mpfb2/targets", name + ".target.gz"), "rt") as f:
            for l in f:
                if l[0] == "#" or not l.strip():
                    continue
                s = l.split()
                i.append(int(s[0]))
                d.append([float(a) for a in s[1:4]])
        return np.array(i, int), np.array(d) * 0.1

    def shape(self, mix):
        V = self.V0.copy()
        for n, w in mix.items():
            i, d = self.target(n)
            if len(i):  # 평균 몸은 빈 파일
                V[i] += d * w
        return V

    def joint(self, V, name):
        q = {a for f in self.groups["joint-" + name] for a in self.quads[f]}
        return V[sorted(q)].mean(0)


def tri(quads):
    T = []
    for q in quads:
        T.append([q[0], q[1], q[2]])
        if len(q) > 3:
            T.append([q[0], q[2], q[3]])
    return np.array(T, int)
