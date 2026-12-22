// Every spot in the room that holds records. Units are metres.
// x runs left to right along the shelf wall, z comes out into the room, yaw -90 faces away from the window wall.
// p = left end of the row at its front bottom edge, w = width of the row, n = approx. record count
// turn = camera angle in degrees when it differs from the usual isometric -45, dist = how close, ghost = furniture that turns see-through
// door = the unit door that opens for this spot, size = record scale where the bay is a little short
window.PLACES = [
 {id:'unit-top', name:'Walnut unit, top left shelf', hint:'The shelf directly above the turntable', p:[.045,1.322,.385], w:.53, n:74, lean:.02, dist:1.35, ghost:['speakerL','chair']},
 {id:'unit-deck', name:'Beside the turntable', hint:'Standing against the left side, next to the turntable', p:[.04,.962,.36], w:.062, n:8, lean:0, turn:25, dist:1.2, ghost:['speakerL','chair']},
 {id:'rattan', name:'Behind the rattan door', hint:'The long door under the amplifier. It folds down', door:'rattan', p:[.625,.678,.378], w:.832, n:138, size:.9, lean:.02, lean2:-.02, turn:-14, dist:1.5, ghost:['speakerL','chair','piles','leaf']},
 {id:'rollup', name:'Behind the roll-up door', hint:'The slatted door under the turntable drawers. It slides up', door:'tambour', p:[.022,.166,.405], w:.52, n:57, lean:.05, lean2:-.05, turn:-14, dist:1.3, ghost:['speakerL','chair','piles']},
 {id:'stack-1', name:'Crate stack, top row', hint:'The tall crate stack right of the walnut unit, loose row on top', p:[1.575,1.082,.33], w:.33, n:34, lean:0, lean2:.2, turn:-18, dist:1.15, ghost:['piles','leaf']},
 {id:'stack-2', name:'Crate stack, second row', hint:'The tall crate stack right of the walnut unit, upper crate', p:[1.575,.73,.33], w:.33, n:48, lean:.03, turn:-18, dist:1.15, ghost:['piles','leaf']},
 {id:'stack-3', name:'Crate stack, third row', hint:'The tall crate stack right of the walnut unit, middle crate', p:[1.575,.378,.33], w:.33, n:38, lean:.03, turn:-18, dist:1.15, ghost:['piles','leaf']},
 {id:'stack-4', name:'Crate stack, bottom row', hint:'The tall crate stack right of the walnut unit, crate on the floor', p:[1.575,.026,.33], w:.33, n:40, lean:0, lean2:.1, turn:-18, dist:1.2, ghost:['piles','leaf','bed']},
 {id:'corner', name:'Corner floor row', hint:'On the floor in the corner, between the crate stack and the first window crate', p:[2.2,.012,.085], w:.245, n:28, yaw:-90, lean:0, lean2:-.12, dist:1.2, ghost:['piles','leaf','bed','speakerR']},
 {id:'window-0', name:'Corner crate', hint:'Low crate between the corner row and the window crates', p:[2.2,.026,.37], w:.328, n:37, yaw:-90, lean:0, lean2:-.06, dist:1.2, ghost:['piles','leaf','bed','speakerR']},
 {id:'window-1', name:'Window crate, left', hint:'Low crate under the monstera and nutcrackers', p:[2.2,.026,.735], w:.35, n:44, yaw:-90, lean:-.08, lean2:.08, dist:1.25, ghost:['piles','leaf','bed','sofa']},
 {id:'window-2', name:'Window crate, right', hint:'Low crate under the record cleaner, next to the sofa', p:[2.2,.026,1.12], w:.35, n:42, yaw:-90, lean:0, lean2:-.2, dist:1.25, ghost:['piles','leaf','bed','sofa']},
 {id:'pine-jazz', name:'Pine shelves, jazz row', hint:'Long shelf under the cookbooks', p:[-2.388,.452,.29], w:2.142, n:395, lean:.2, lean2:-.02, dist:1.35, ghost:['chair','holiday','speakerL','stump','table']},
 {id:'pine-floor-l', name:'Pine shelves, floor row left', hint:'On the floor under the jazz row, left of the black speaker', p:[-2.385,.012,.27], w:.945, n:118, lean:.16, lean2:-.02, dist:1.35, ghost:['chair','holiday','speakerL','stump','table']},
 {id:'pine-floor', name:'Pine shelves, floor row right', hint:'On the floor under the jazz row, right of the black speaker', p:[-1.122,.012,.27], w:.867, n:122, lean:.02, lean2:.06, dist:1.35, ghost:['chair','holiday','speakerL','stump','table']},
 {id:'speaker-l', name:'On the left speaker', hint:'Lying flat, wood block on top', flat:1, p:[-.21,1.005,.66], n:7, dist:1.4, ghost:['chair']},
 {id:'speaker-r', name:'On the right speaker', hint:'Lying flat on the speaker by the crate stack', flat:1, p:[2.1,1.0,.24], n:8, dist:1.4, ghost:['leaf']},
 {id:'pile-1', name:'Floor pile, left', hint:'Leaning in front of the corner, covers facing out', p:[1.93,.012,.92], w:.19, n:26, lean:-.17, dist:1.4, ghost:['bed']},
 {id:'pile-2', name:'Floor pile, right', hint:'Leaning in front of the window crates, covers facing out', p:[1.92,.012,1.29], w:.21, n:32, lean:-.19, dist:1.4, ghost:['bed']},
 {id:'leaning', name:'Leaning under the monstera', hint:'Covers facing out, against the back crates', p:[2.45,.4,.775], w:.07, n:8, lean:-.12, dist:1.3, ghost:['leaf','piles','speakerR','holiday']},
 {id:'leaning-2', name:'Leaning behind the nutcrackers', hint:'Cover facing out, against the back crates', p:[2.45,.4,1.105], w:.07, n:8, lean:-.12, dist:1.3, ghost:['leaf','piles','holiday']},
 {id:'red-top', name:'Flat on the window crate', hint:'Lying on top of the left window crate', flat:1, p:[2.28,.393,.86], n:5, dist:1.3, ghost:['leaf']},
 {id:'leaning-3', name:'Leaning behind the corner row', hint:'Cover facing out, behind the records on the floor in the corner', p:[2.565,.2,.42], w:.012, n:1, lean:-.1, dist:1.2, ghost:['leaf','piles','speakerR','bed']}
];
