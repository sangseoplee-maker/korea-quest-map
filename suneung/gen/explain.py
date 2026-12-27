"""일반 문항의 해설을 두껍게 한다. 문항을 만든 뒤 저장할 때 붙이므로 문항 번호와 차례는 바뀌지 않는다."""


def eng(X):
    import eng_ko as K
    n = 0
    for x in X:
        if not x.get('rd') and not x.get('scr'):
            assert K.attach(x) or K.attach2(x) or K.attach3(x), x['fam']; n += 1
    return n


FN = dict(eng=eng)


def run(s, X):
    return FN[s](X) if s in FN else 0
