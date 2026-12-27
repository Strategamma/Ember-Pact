import {dragonPlan} from './dragon.js';
self.onmessage=({data})=>self.postMessage(dragonPlan(data));
