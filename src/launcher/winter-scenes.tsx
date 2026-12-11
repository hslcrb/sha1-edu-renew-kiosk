import {useRef} from 'react';
import {VillageSnow} from './village-snow';

const views = ['meadow','ryokan','hanok'] as const;

export function WinterScenes(){
  const sceneRef = useRef<HTMLDivElement>(null);
  return <div className="winter-scenes" ref={sceneRef} aria-hidden="true">
    <div className="winter-stage">
      {views.map(name=><img key={name} alt="" draggable={false}
        className={'winter-view winter-'+name}
        src={'/assets/winter/'+name+'.webp'} />)}
    </div>
    <VillageSnow sceneRef={sceneRef}/>
  </div>;
}
