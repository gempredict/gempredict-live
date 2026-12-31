import test from 'node:test';
import assert from 'node:assert/strict';
import {scenarioCalculatorInteraction} from './helpers/renderReports.mjs';

const text=n=>typeof n==='string'?n:Array.isArray(n)?n.map(text).join(''):n?.props?text(n.props.children):'';
async function driver(props){
 const ui=await scenarioCalculatorInteraction({},props);let tree=ui.render();
 const node=(kind,label)=>ui.nodes(tree,n=>n.type===kind&&(n.props['aria-label']===label||text(n.props.children)===label))[0];
 return {html:()=>ui.html(tree),node,click(label){const n=node('button',label);assert.ok(n&&!n.props.disabled,label);n.props.onClick();tree=ui.render();},
 set(label,value,checked){const n=['input','select'].map(kind=>node(kind,label)).find(Boolean);assert.ok(n,label);n.props.onChange({target:{value,checked}});tree=ui.render();},
 toggle(open){node('details','Advanced options').props.onToggle({currentTarget:{open}});tree=ui.render();}};
}

test('single view shows independent raw net, break-even, and available grade rows immediately',async()=>{
 const d=await driver({embedded:true,cardDescription:'McGonigle #BCP-79 · Reptilian Refractor',gradingContext:'Preliminary photo assessment: PSA 8–9.'});
 assert.match(d.html(),/Reptilian Refractor/);
 assert.match(d.html(),/Preliminary photo assessment: PSA 8–9/);
 assert.doesNotMatch(d.html(),/Continue to PSA Grading|Expected value/);
 assert.equal(d.node('details','Advanced options').props.open,false);
 d.set('Estimated raw resale price','100');d.set('Raw selling fee (%)','10');
 assert.match(d.html(),/\$90\.00/);
 d.set('Submission fee per card','25');d.set('Graded selling fee (%)','10');
 assert.match(d.html(),/\$127\.78/);
 d.set('PSA 9 hypothetical resale price','130');
 assert.match(text(d.node('tr','PSA 9 scenario')),/\+\$2\.00/);
 assert.match(text(d.node('tr','PSA 8 scenario')),/—/);
 assert.match(text(d.node('tr','PSA 10 scenario')),/—/);
});

test('starter assumptions require an explicit action, are editable, and leave existing values intact',async()=>{
 const d=await driver();d.set('Submission fee per card','30');
 assert.equal(d.node('input','Raw selling fee (%)').props.value,'');
 d.click('Fill blank costs with illustrative USD starters');
 assert.equal(d.node('input','Submission fee per card').props.value,'30');
 assert.equal(d.node('input','Raw selling fee (%)').props.value,'10');
 assert.equal(d.node('input','PSA 10 hypothetical resale price').props.value,'');
 assert.match(d.html(),/editable examples, not current rates/);
 d.set('Raw selling fee (%)','12');
 assert.equal(d.node('input','Raw selling fee (%)').props.value,'12');
});

test('advanced expenses and acquisition change only their applicable results',async()=>{
 const d=await driver();d.click('Load synthetic example');
 assert.match(text(d.node('tr','PSA 10 scenario')),/\+\$82\.00/);
 d.toggle(true);d.set('Original purchase price (optional)','');d.set('Raw fixed selling fee','3');
 assert.match(text(d.node('tr','PSA 10 scenario')),/\+\$84\.00/);
 d.set('Insurance — batch total','6');
 assert.match(text(d.node('tr','PSA 10 scenario')),/\+\$83\.00/);
 d.toggle(false);d.toggle(true);
 assert.equal(d.node('input','Insurance — batch total').props.value,'6');
 assert.match(d.html(),/Lifetime results require purchase cost/);
 d.set('Show lower grade scenarios',undefined,true);d.set('PSA 7 hypothetical resale price','60');
 assert.match(text(d.node('tr','PSA 7 scenario')),/-\$88\.00/);
});

test('report resume seeds the compact worksheet and advanced position from a permitted draft',async()=>{
 const resume={initial:{worksheet:{common:{currency:'USD',rawSalePrice:{value:'100',basis:'user_supplied'}},
  submission:{costs:{gradingFee:{value:'25',basis:'user_supplied'}}},prices:{'9':'130'},advanced:true}}};
 const d=await driver({embedded:true,resume});
 assert.equal(d.node('input','Submission fee per card').props.value,'25');
 assert.equal(d.node('input','PSA 9 hypothetical resale price').props.value,'130');
 assert.equal(d.node('details','Advanced options').props.open,true);
});
