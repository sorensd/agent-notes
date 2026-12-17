"""Generate independent submissions. Never execute generated files automatically."""
import argparse, os, hashlib, json, pathlib, subprocess, tempfile, time
root = pathlib.Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('engine', choices=['codex','qwen','opencode'])
parser.add_argument('output', type=pathlib.Path)
parser.add_argument('--reverse', action='store_true')
parser.add_argument('--only',choices=['notes','plain'])
args=parser.parse_args()
args.output.mkdir(parents=True, exist_ok=False)
prompt=(root/'bench/prompt.txt').read_text()
notes=(root/'bench/context.txt').read_text()
for arm in (['notes','plain'] if args.reverse else ['plain','notes']):
    if args.only and args.only != arm: continue
    task=prompt if arm=='plain' else 'Reference material for the task follows.\n'+notes+'\nEnd of reference material.\n'+prompt
    with tempfile.TemporaryDirectory() as folder:
        if args.engine=='codex':
            cmd=['codex','exec','--ephemeral','--sandbox','read-only','--skip-git-repo-check','--json','-']
        elif args.engine=='qwen':
            cmd=[os.environ.get('QWEN_RUNNER',str(pathlib.Path.home()/'.local/bin/cf-coder-review')),task]
        else:
            cmd=[os.environ.get('OPENCODE_BIN',str(pathlib.Path.home()/'.local/share/opencode-v2/bin/opencode')),'run','--standalone','--archived','--agent','plan','--model','cloudflare-direct/@cf/zai-org/glm-4.7-flash','--format','json',task]
        start=time.monotonic()
        run=subprocess.run(cmd,cwd=folder,text=True,input=task if args.engine=='codex' else '',capture_output=True,timeout=240)
        report=dict(engine=args.engine,arm=arm,seconds=round(time.monotonic()-start,2),input_sha256=hashlib.sha256(task.encode()).hexdigest())
        if run.returncode:
            raise SystemExit((run.stderr+run.stdout)[-600:])
        answer=run.stdout
        if args.engine=='codex':
            events=[json.loads(line) for line in run.stdout.splitlines()]
            items=[e['item'] for e in events if e['type']=='item.completed']
            if any(x['type'] not in ('agent_message','reasoning') for x in items):
                raise SystemExit('agent attempted to use tools')
            answer=[x['text'] for x in items if x['type']=='agent_message'][-1]
            report['usage']=events[-1].get('usage')
        if args.engine=='opencode':
            events=[json.loads(line) for line in run.stdout.splitlines()]
            if any(e['type'] in ('tool_use','error') for e in events):
                raise SystemExit([(e['type'],e.get('error',{}).get('name')) for e in events if e['type'] in ('tool_use','error')])
            answer=''.join(e['part']['text'] for e in events if e['type']=='text')
        if not answer.strip(): raise SystemExit('empty response')
        report['output_sha256']=hashlib.sha256(answer.encode()).hexdigest()
        (args.output/(arm+'.txt')).write_text(answer)
        (args.output/(arm+'.json')).write_text(json.dumps(report,indent=2)+'\n')
        print(report,flush=True)
