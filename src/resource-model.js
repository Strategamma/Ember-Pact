import * as T from 'three';
import {chest,relic} from './table-models.js';

export function resourceModel(c,centre){
  const root=c.resource==='crate'?chest():relic();
  root.rotation.order='YXZ';
  root.rotation.x=-Math.PI/2;
  root.rotation.y=c.resource==='crate'?-.35:.18;
  root.scale.setScalar(c.resource==='crate'?.425:.45);
  root.name=c.resource+'_'+c.id.replace(':','_');
  root.position.copy(centre).add(new T.Vector3(.08,.4,-.08));
  root.castShadow=true;
  return root;
}
