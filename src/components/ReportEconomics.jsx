import {useEffect,useId,useRef,useState} from 'react';

export default function ReportEconomics({id,children}) {
  const fragment='#grading-economics-'+useId().replaceAll(':','');
  const [opened,setOpened]=useState(false);
  const trigger=useRef(null);
  const heading=useRef(null);
  const entered=useRef(false);

  useEffect(()=>{
    function sync() {
      const active=window.location.hash===fragment;
      setOpened(active);
    }
    window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[fragment]);
  useEffect(()=>{
    if(opened) heading.current?.focus();
    else if(entered.current) trigger.current?.focus();
  },[opened]);

  function open() {
    entered.current=true;
    window.location.hash=fragment;
  }

  return <section id={id} aria-label="Grading economics">
    <button ref={trigger} type="button" aria-expanded={opened} aria-controls={id+'-worksheet'}
      hidden={opened} onClick={open}>Open grading economics for this card</button>
    <div id={id+'-worksheet'} hidden={!opened} className="gp-detail-body">
      <button type="button" onClick={()=>window.history.back()}>Return to Report</button>
      <h3 tabIndex={-1} ref={heading}>Grading break-even</h3>
      {children}
    </div>
  </section>;
}
