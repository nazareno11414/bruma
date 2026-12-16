"""Prueba aislada de la aplicación de escritorio. Windows x64"""
from bench import *
def desktop(exe):
    f=Path(os.environ['LOCALAPPDATA'])/'Bruma'/'Pruebas'/'test.txt'
    base=f.stat().st_mtime_ns if f.exists() else 0
    start=now()
    proc=subprocess.Popen([str(exe),'--probe'],creationflags=subprocess.CREATE_NO_WINDOW)
    root=psutil.Process(proc.pid)
    samples=[]
    while proc.poll() is None and now()-start<35:
        snap1=snap([root])
        ts=now()-start
        if snap1:
            samples.append([round(ts,3),mem(snap1),round(sum(c for c,m in snap1.values()),4)])
        time.sleep(.23)
    if proc.poll() is None:
        raise RuntimeError('No se pudo completar el diagnóstico de escritorio.')
    if not f.exists() or f.stat().st_mtime_ns==base:
        raise RuntimeError('No se completó la prueba nativa. ¿Está en uso el puerto de pruebas 38551?')
    decoder=json.JSONDecoder()
    data=f.read_text(encoding='utf-8-sig').strip()
    parts=[]
    while data:
        x,end=decoder.raw_decode(data)
        parts.append(x);data=data[end:]
    out={'elapsed':round(now()-start,2),'run':parts,'samples':samples}
    print(out['elapsed'],out['run'])
    for name,a,b in [('video1',5,8),('video2',12,15),('radio',19,22)]:
        win=[s for s in samples if a<=s[0]<=b]
        if len(win)<4:continue
        secs=win[-1][0]-win[0][0]
        out[name]={'memory':round(statistics.median(s[1] for s in win),1),'cpu':round((win[-1][2]-win[0][2])/secs/psutil.cpu_count()*100,2)}
        print(name,out[name])
    Path('escritorio.json').write_text(json.dumps(out),encoding='utf8')
if __name__=='__main__':
    desktop(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path('../outputs/Bruma3/Bruma.exe').resolve())
