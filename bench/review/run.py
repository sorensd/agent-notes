"""Point NOTES at a reviewed Agent Notes directory. Run separately from scoring."""
import os, subprocess, tempfile, pathlib, json, time, shutil
p=pathlib.Path(__file__).resolve().parent
for arm in ['notes','plain']:
    if any(pathlib.Path(arm+ext).exists() for ext in ['.txt','.json']):
        raise SystemExit('Use a fresh output directory')
    task=(p/'task.txt').read_text()
    with tempfile.TemporaryDirectory() as d:
        if arm=='notes':
            source=pathlib.Path(os.environ['NOTES'])
            for f in source.rglob('*.md'):
                if not f.is_file() or f.is_symlink() or not f.resolve().is_relative_to(source.resolve()): continue
                if f.relative_to(source).parts[0] in ('.git','bench','site'): continue
                dest=pathlib.Path(d)/'handbook'/f.relative_to(source)
                dest.parent.mkdir(parents=True,exist_ok=True)
                shutil.copyfile(f,dest)
            task+='\nUse Agent Notes. Read handbook/SKILL.md and look up relevant sections under handbook/ using read-only local file inspection only.'
        else:
            task+='\nUse your own knowledge. No tools or reference files.'
        start=time.monotonic()
        proc=subprocess.run(['codex','exec','--ephemeral','--sandbox','read-only','--skip-git-repo-check','--json','-'],input=task,text=True,capture_output=True,cwd=d,timeout=300)
        if proc.returncode: raise SystemExit(proc.stderr[-400:])
        events=[json.loads(x) for x in proc.stdout.splitlines()]
        items=[x['item'] for x in events if x['type']=='item.completed']
        commands=[x['command'] for x in items if x['type']=='command_execution']
        if bool(commands)!=(arm=='notes'):raise SystemExit('Unexpected retrieval behavior')
        answer=[x['text'] for x in items if x['type']=='agent_message'][-1]
        out=pathlib.Path.cwd()
        (out/(arm+'.txt')).write_text(answer)
        (out/(arm+'.json')).write_text(json.dumps({'seconds':round(time.monotonic()-start,2),'usage':events[-1].get('usage'),'commands':commands},indent=2)+'\n')
        print(arm,len(commands),flush=True)
