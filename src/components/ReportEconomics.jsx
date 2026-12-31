import {useEffect,useId,useRef,useState} from 'react';

export default function ReportEconomics({id,children,resume}) {
  const fragment='#grading-economics-'+useId().replaceAll(':','');
  const [opened,setOpened]=useState(resume?.initial?.economics===true);
  const trigger=useRef(null);
  const heading=useRef(null);
  const entered=useRef(false);

  useEffect(()=>{
    function sync() {
      const active=window.location.hash===fragment;
      setOpened(active);
      resume?.save({economics:active});
    }
    window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[fragment,resume]);
  useEffect(()=>{
    if(opened) heading.current?.focus();
    else if(entered.current) trigger.current?.focus();
  },[opened]);

  function open() {
    entered.current=true;
    window.location.hash=fragment;
  }

  function returnToReport() {
    if (entered.current && window.location.hash===fragment) window.history.back();
    else {
      entered.current=true;
      setOpened(false);
      resume?.save({economics:false});
    }
  }

  return <section id={id} aria-label="Grading economics">
    <style>{'.gp-economics-action{min-height:44px;margin:8px 0;border:1px solid #aeb5a8;border-radius:7px;padding:6px 12px;background:white;color:#20271f;font-weight:650;cursor:pointer}'}</style>
    <button className="gp-economics-action" ref={trigger} type="button" aria-expanded={opened} aria-controls={id+'-worksheet'}
      hidden={opened} onClick={open}>Open grading economics for this card</button>
    <div id={id+'-worksheet'} hidden={!opened} className="gp-detail-body">
      <button className="gp-economics-action" type="button" onClick={returnToReport}>Return to Report</button>
      <h3 tabIndex={-1} ref={heading}>Grading break-even</h3>
      {children}
    </div>
  </section>;
}
