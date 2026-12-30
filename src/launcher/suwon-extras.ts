import {Group,Quaternion,Vector3} from 'three';

// Route samples come from the same stop sequence, bends, traffic lights and
// four tyre height probes as the original 88 bus in the Suwon viewer.
export function setupExtras(extras:Group){
    const bus=extras.getObjectByName('bus88');
    const {route,fps}=bus.userData as {route:number[];fps:number};
    const target=new Vector3(),rotation=new Quaternion();
    return (seconds:number)=>{
        const frame=Math.min(seconds*fps,route.length/7-1);
        const i=Math.floor(frame),mix=frame-i,offset=i*7;
        bus.position.fromArray(route,offset);
        bus.quaternion.fromArray(route,offset+3).normalize();
        if(mix){
            bus.position.lerp(target.fromArray(route,offset+7),mix);
            bus.quaternion.slerp(rotation.fromArray(route,offset+10).normalize(),mix);
        }
    };
}
