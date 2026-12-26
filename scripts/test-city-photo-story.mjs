import assert from 'node:assert/strict';
import {storyFrame,STORY_WIDTH,STORY_HEIGHT} from '../src/components/cityPhotoStory.ts';
assert.equal(STORY_WIDTH,1080);assert.equal(STORY_HEIGHT,1920);
for(const [w,h] of [[1280,900],[1920,1080],[390,844],[400,400],[70,3000],[3000,70]]){
 const f=storyFrame(w,h);assert(f.width<=960&&f.height<=900);assert(f.x>=60&&f.y>=515&&f.x+f.width<=1020&&f.y+f.height<=1415);assert(Math.abs(f.width/f.height-w/h)<=3/Math.max(1,f.height)*Math.max(1,w/h));
}
console.log('Actual scene fit inside 9:16 story card, landscape and portrait framing passed.');
