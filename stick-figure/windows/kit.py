"""Windows side of the voice kit.   kit.py            do waiting jobs (Task Scheduler starts this every minute with pythonw, so no window opens)
                                 kit.py download   fetch the two models (about 6 GB, once)
                                 kit.py test       read 5 sentences and check them, exit code 1 when that fails"""
import glob, json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE)
for d in ('jobs', 'finished', 'logs', 'voices'): os.makedirs(d, exist_ok=True)
def alive(pid):
    if sys.platform != 'win32':
        try: os.kill(pid, 0); return True
        except OSError: return False
    import ctypes; k = ctypes.windll.kernel32; h = k.OpenProcess(0x1000, False, pid)
    if not h: return False
    c = ctypes.c_ulong(); k.GetExitCodeProcess(h, ctypes.byref(c)); k.CloseHandle(h); return c.value == 259
def locked():
    """True when another copy is already working"""
    for _ in range(2):
        try: f = os.open('logs/lock', os.O_CREAT | os.O_EXCL | os.O_WRONLY); os.write(f, str(os.getpid()).encode()); os.close(f); return False
        except FileExistsError:
            try: pid = int(open('logs/lock').read() or 0)
            except (OSError, ValueError): pid = 0
            if pid and alive(pid): return True
            try: os.remove('logs/lock')
            except OSError: return True
    return True
def awake(on):
    if sys.platform == 'win32': import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000001 if on else 0x80000000)
def work():
    if not glob.glob('jobs/*.json') or locked(): return
    try:
        awake(True)
        if sys.stdout is None or '--log' in sys.argv: sys.stdout = sys.stderr = open('logs/worker.txt', 'a', encoding='utf-8', buffering=1)   # pythonw has no console
        import worker; worker.main()
    except Exception:
        import traceback; traceback.print_exc()
        if sys.argv[1:] == ['test']: raise
    finally: awake(False); os.remove('logs/lock')
def main():
    a = sys.argv[1] if len(sys.argv) > 1 else ''
    if a == 'download':
        from huggingface_hub import snapshot_download; import worker, whisper
        print('  ', worker.TTS_ID, flush=True); snapshot_download(worker.TTS_ID); print('  ', worker.ASR_ID, flush=True); whisper.load_model(worker.ASR_ID, device='cpu')
    elif a == 'test':
        L = json.load(open('lines.json', encoding='utf-8'))[:int(os.environ.get('TEST_LINES', 5))]; v = 'my_voice' if os.path.exists('voices/my_voice.wav') else 'male'
        with open('jobs/voxtest.json', 'w', encoding='utf-8') as f: json.dump({'name': 'voxtest', 'voice': v, 'lines': L, 'captions': [[l] for l in L]}, f, ensure_ascii=False)
        t = time.time(); work(); last = open('logs/voxtest.log', encoding='utf-8').read().strip().splitlines()[-1]; print(f'{last}  ({time.time() - t:.0f}s)'); sys.exit(0 if last.startswith('DONE') else 1)
    else: work()
if __name__ == '__main__': main()
