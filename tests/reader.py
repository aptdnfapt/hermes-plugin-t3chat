"""Run in an isolated Hermes 1.1 environment. Uses an in-memory store only."""
from pathlib import Path
import sqlite3, sys, json
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import plugin_api as m
from fastapi import HTTPException

db=sqlite3.connect(':memory:');db.row_factory=sqlite3.Row
db.execute('CREATE TABLE messages(id INTEGER PRIMARY KEY, session_id, role, content, tool_call_id, tool_calls, tool_name, timestamp, display_order, display_identity, message_uid, active, compacted, display_kind, display_metadata, _compressed_summary, api_content)')
db.execute("CREATE INDEX idx_messages_display_page ON messages(session_id, display_order, active DESC, id DESC) WHERE active = 1 OR compacted = 1")
def add(role,body,uid,call=None,calls=None,active=1,compacted=0):
    i=db.execute('select count(*) from messages').fetchone()[0]+1
    db.execute('insert into messages values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(i,'chat',role,body,call,calls,'terminal' if call else None,i,i,str(i),uid,active,compacted,None,None,0,None))
    return i
for n in range(50):
    add('user',f'Question {n}',f'q{n}')
    add('assistant',f'Answer {n}',f'a{n}')
old=add('user','Last question','q50',active=0)
for n in range(155):
    add('assistant','',f'c{n}',calls=json.dumps([{'id':str(n),'function':{'arguments':'input'}}]))
    tool=add('tool',f'RESULT {n}',f't{n}',call=str(n))
add('user','Last question','q50')
add('assistant','Last answer','a50')
def page(before=0,turn=0,detail=0):
    return m._turns(db,['chat'],Path.cwd(),before,turn,detail)
r=page(); turns=r['turns']; assert len(turns)==24 and turns[-1]['id']==old
assert turns[-1]['tools']==155 and turns[-1]['answers']==['Last answer']
while r['more']:
    r=page(before=turns[0]['id']);turns=r['turns']+turns
assert len(turns)==51 and [t['ask'] for t in turns[:-1]]==[f'Question {i}' for i in range(50)]
assert 'RESULT' not in str(turns) and 'RESULT' not in str(page(turn=old))
assert page(turn=old,detail=tool)=={'input':'input','output':'RESULT 154'}
try:
    page(turn=1,detail=tool)
except HTTPException as e:
    assert e.status_code==404
else:
    raise AssertionError('cross-turn result exposed')
print('PASS: 51 turns, compaction address, 155 tools, lazy payloads, wrong-turn refusal')
# Protect the answer that came before a notification.

notice='[IMPORTANT: 7 background process results arrived while this session was busy. Treat them as one batch.]\n\n[IMPORTANT: Background process proc_7 finished]\n\n'+m._INTERNAL+' Do not treat it as user input.]'
add('user',notice,'batch')
add('user','[IMPORTANT: Background process proc_8 completed normally (exit code 0).\nCommand: pwd\nOutput:\n/tmp]','job')
add('assistant','Automatic answer to job','jobresponse')
add('user','Five background jobs finished','typed')
db.execute("UPDATE messages SET display_kind='process_complete' WHERE message_uid='typed'")
add('user','[IMPORTANT: Background process example] is quoted. Why?', 'quote')
add('assistant','First response','first')
add('tool','one','res1');add('assistant','Still checking','second');add('tool','two','res2')
add('assistant','## Results\n\n**Done**','last')
turns=page()['turns'];t=turns[-1];assert turns[-3]['id']==old and t['ask'].endswith('Why?'),turns[-5:]
assert turns[-2]['ask']=='' and turns[-2]['answers']==['Automatic answer to job']
tools=page(turn=t['id'])['tools'];a,b,c=t['order'];assert a<tools[0]['order']<b<tools[1]['order']<c
assert t['answers'][-1].startswith('## Results') and turns[-3]['answers']==['Last answer']
print('PASS: typed, single and batched notices excluded; quoted text and activity order preserved')

add('user','[IMPORTANT: Background process example completed normally]', 'literal')
add('assistant','Genuine reply','genuine')
add('user','Board updated','board')
db.execute("UPDATE messages SET display_kind='internal_notification' WHERE message_uid='board'")
add('assistant','Automatic response','auto')
add('tool','Background output','autoresult')
r=page();last,follow=r['turns'][-2:]
assert not follow['ask'] and follow['answers']==['Automatic response'] and follow['tools']==1
assert 'Board updated' not in str(r)
assert last['ask'].endswith('normally]') and last['answers']==['Genuine reply'] and not last['tools']
add('user','Keep this question','real')
add('assistant','Normal answer','realanswer')
assert not page()['automated'] and page()['turns'][-1]['answers']==['Normal answer']
add('user',notice+'\n\n@file:/example.txt\n\nA real question', 'merged')
add('assistant','Preserve this answer','mergedanswer')
assert page()['turns'][-1]['ask']=='@file:/example.txt\n\nA real question'
assert page()['turns'][-1]['answers']==['Preserve this answer']
print('PASS: notification and auto-reply isolated; literal question and merged prompt preserved')

add('user','Review the work','work')
add('assistant','Review running','reviewing')
add('user','[ASYNC DELEGATION BATCH COMPLETE — test]','review')
db.execute("UPDATE messages SET display_kind='async_delegation_complete' WHERE message_uid='review'")
add('user',notice,'no-duplicate')
assert page()['turns'][-1]['answers']==['Review running']
add('assistant','Applying changes','progress')
result=add('tool','private tool output','apply')
add('assistant','Finished\nMEDIA:/example.png','report')
previous,report=page()['turns'][-2:]
assert previous['answers']==['Review running'] and not report['ask']
assert report['answers']==['Applying changes','Finished\nMEDIA:/example.png'] and report['tools']==1
assert 'private tool output' not in str(page()) and 'BATCH COMPLETE' not in str(page())
assert page(turn=report['id'],detail=result)['output']=='private tool output'
for j in range(24):
    add('user',f'Next question {j}',f'next-{j}')
fresh=page();assert fresh['more'] and len(fresh['turns'])==24
assert page(before=fresh['turns'][0]['id'])['turns'][-2:]==[previous,report]
print('PASS: earlier reply, resumed report, media and lazy details retained across page boundary')
