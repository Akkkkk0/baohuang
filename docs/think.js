import {decide} from './engine.js';

// An offline file has an opaque origin. Its worker contains all dependencies
// in a single script, so it doesn't need to fetch any submodules.
function startWorker() {
  const source = document.getElementById('offline-worker');
  if (!source) return new Worker(new URL('./worker.js',import.meta.url),{type:'module',name:'三国保皇'});
  const url = URL.createObjectURL(new Blob([source.textContent],{type:'text/javascript'}));
  try { return new Worker(url,{name:'三国保皇'}); }
  finally { URL.revokeObjectURL(url); }
}

let worker, failed = false, pending, sequence = 0;
function fallback() {
  worker?.terminate();
  failed = true;
  const task = pending;
  if (task) task.finish(decide(task.view,{...task.options,budget:0}));
}

export function warmup() {
  if (worker || failed) return;
  try {
    worker = startWorker();
    worker.onmessage = ({data}) => {
      if (pending?.id === data.id) pending.finish(data.result);
    };
    worker.onerror = event => {
      event.preventDefault();
      console.warn('后台推演不可用，启用快速策略',event.message);
      fallback();
    };
  } catch {
    fallback();
  }
}

export function cancelThought() {
  pending?.finish(null);
}

export function think(view, prefs) {
  cancelThought();
  warmup();
  const options = {chatter:prefs.chatter};
  if (prefs.speed <= 80) Object.assign(options,{budget:5,samples:6});
  else if (prefs.speed <= 380) Object.assign(options,{budget:20,samples:14});
  if (failed) return Promise.resolve(decide(view,{...options,budget:0}));
  return new Promise(resolve => {
    const id = ++sequence;
    const timeout = setTimeout(fallback,1800);
    pending = {id,view,options,finish(result) {
      clearTimeout(timeout);
      pending = null;
      resolve(result);
    }};
    try { worker.postMessage({id,view,options}); }
    catch { fallback(); }
  });
}
