// Bound UI watchdog by the job's declared budget, not by an unrelated network run setting.
export function responseWindow(stallMs,type,settings={},study={}) {
 const n=(x,f,max)=>Number.isFinite(x)&&x>0?Math.min(x,max):f;
 const seconds=type==='risk'?n(study?.totalSeconds,60,300)+n(study?.perSolve,3,30):n(settings?.timeLimit,20,600);
 return Math.max(stallMs+45000,(90+seconds)*1000);
}
