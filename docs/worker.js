import {decide} from './engine.js';

self.onmessage = ({data:{id,view,options}}) => {
  self.postMessage({id,result:decide(view,options)});
};
