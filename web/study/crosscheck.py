"""Second, separate implementation of three patterns, written from RULES.md, to catch mistakes in the main code.
Usage: python3 study/crosscheck.py   (needs study/data; standard library only)"""
import csv, json, os
H = os.path.dirname(os.path.abspath(__file__))

def load(sym):
    with open(f"{H}/data/{sym}-4h.csv") as f:
        return [tuple(float(r[k]) for k in ("open", "high", "low", "close")) for r in csv.DictReader(f)]

def study(sym, find):
    k = load(sym); n = len(k)
    tr = [k[0][1] - k[0][2]] + [max(k[i][1], k[i-1][3]) - min(k[i][2], k[i-1][3]) for i in range(1, n)]
    atr = lambda i: sum(tr[i-13:i+1]) / 14
    def trend(i):
        avg = sum(x[3] for x in k[i-19:i+1]) / 20
        return (k[i][3] > avg and k[i][3] > k[i-10][3]) - (k[i][3] < avg and k[i][3] < k[i-10][3])
    out, busy = [], -1
    for i in range(60, n):
        if i <= busy: continue
        d = find(k, i, atr, trend)
        if not d: continue
        a = atr(i)
        if i + 1 >= n: continue
        e = k[i+1][0]; res = None
        for j in range(i + 1, min(n, i + 31)):
            against = (e - k[j][2]) if d > 0 else (k[j][1] - e)
            favour = (k[j][1] - e) if d > 0 else (e - k[j][2])
            if against >= 2 * a: res = ("failed", -2 * a / e, j); break
            if favour >= 2 * a: res = ("worked", 2 * a / e, j); break
        if res is None:
            if i + 30 >= n: continue
            res = ("unclear", d * (k[i+30][3] / e - 1), i + 30)
        out.append(res); busy = res[2]
    return out

def hammer(k, i, atr, trend):
    o, h, l, c = k[i]; b = abs(c - o); r = h - l
    return 1 if trend(i-1) < 0 and r >= atr(i-1) and b > .05*r and min(o, c)-l >= 2*b and h-max(o, c) <= .1*r else 0

def engulf(k, i, atr, trend):
    (o1, _, _, c1), (o, _, _, c) = k[i-1], k[i]; a = atr(i-2)
    return 1 if trend(i-2) < 0 and c1 < o1 and c > o and o <= c1 + .05*a and c > o1 and c - o >= .5*a else 0

def evening(k, i, atr, trend):
    (o1, _, _, c1), (o2, _, _, c2), (o3, _, _, c3) = k[i-2], k[i-1], k[i]
    return -1 if trend(i-3) > 0 and c1 - o1 >= .6*atr(i-3) and abs(c2-o2) <= .3*(c1-o1) and c3 < o3 and c3 < (o1+c1)/2 else 0

ok = True
for name, f in (("hammer", hammer), ("bullish-engulfing", engulf), ("evening-star", evening)):
    t = study("BTCUSDT", f) + study("ETHUSDT", f); n = len(t)
    mine = (n, round(sum(x[0] == "worked" for x in t)/n, 4), round(sum(x[0] == "failed" for x in t)/n, 4), round(sum(x[1] for x in t)/n, 5))
    j = json.load(open(f"{H}/results/{name}-4h.json")); main = (j["sampleSize"], j["successRate"], j["failureRate"], j["averageMove"])
    same = mine[0] == main[0] and all(abs(a-b) < 2e-4 for a, b in zip(mine[1:], main[1:])); ok &= same
    print(name, "MATCH" if same else "DIFFERENT", mine, main)
raise SystemExit(0 if ok else 1)
