import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
 p=b.new_page();p.set_default_timeout(3000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_content('<main data-slot="aui_thread-viewport"><section data-slot="aui_response-group"><i data-message-streaming="true" data-slot="aui_message-streaming-marker"></i><div data-slot="aui_assistant-message-content"><div data-slot="tool-block" data-tool-row>Run</div></div></section></main>')
 p.add_script_tag(content=Path('desktop/plugin.js').read_text().split('// Native activity disclosure')[-1].replace('export default {','window.plugin = {'))
 p.evaluate('() => window.plugin.register({onDispose: fn=>window.cleanup=fn})')
 btn=p.locator('button[data-t3-activity]');rows=p.locator('[data-tool-row]:visible');expect(btn).to_have_text('Working · 1 tool call');expect(rows).to_have_count(0)
 btn.press('Enter');expect(rows).to_have_count(1);btn.press('Space');expect(rows).to_have_count(0)
 p.evaluate("() => {let r=document.querySelector('[data-tool-row]'); for(let i=1;i<150;i++) r.parentElement.append(r.cloneNode(true));}");expect(btn).to_have_text('Working · 150 tool calls');expect(rows).to_have_count(0)
 p.evaluate("() => document.querySelector('[data-tool-row]').innerHTML='<form>Approve</form>'");expect(rows).to_have_count(1)
 p.evaluate("() => document.querySelector('[data-tool-row]').innerHTML='<aside data-slot=clarify-inline>Question</aside>'");expect(rows).to_have_count(1)
 p.evaluate("() => document.querySelector('[data-tool-row]').innerHTML='<span role=alert>Error</span>'");expect(rows).to_have_count(1)
 p.evaluate('() => window.cleanup()');expect(btn).to_have_count(0);expect(rows).to_have_count(150);p.wait_for_timeout(200);expect(btn).to_have_count(0);assert not errors,errors
 print('PASS: Enter and Space, 150 calls, approval, question, alert, cleanup')
 b.close()
