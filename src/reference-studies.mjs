// Original, illustrative study briefs. A study is never an implicit approval.
// Each row specifies the object, deciding fact and meaningful action.
const collections=[
 ['Travel','rail','#f6f3ea','#191917','#af2618','Use tabular numerals and align the route with its departure.','A loud ticket button hides the time.',[
 'Zürich to Milan|08:33 · Platform 4|Open ticket','Oslo Central|Track 7 · 14:10|View map','Flight 432|Gate B16 · Boarding|Show pass','Lisbon Metro|3 journeys left|Top up','Bergen ferry|Delayed 20 min|View alternatives','Berlin Hbf|12 min connection|Find platform','Zone 2|Expires 18:40|Extend','Carriage 6|Seat 24A · Window|Change seat','City bike 081|Dock 14 · Available|Reserve','Westbound|Next train in 4 min|Show stops']],
 ['Music','record','#ffedd2','#141311','#b62e11','Give the sleeve presence and the track name priority over elapsed time.','A row of equally bold metadata makes the title hard to find.',[
 'Phase Shift|Noma · 1:24 of 4:08|Resume','Blue Room|Live · 94.5 FM|Listen','Nocturne|Piano · 5:12|Play','Overtone|Side B · 33 rpm|Turn over','Field notes|Track 3 of 8|Continue','Harbor|Stereo · WAV|Download','Quiet hours|Ends at 23:00|Change timer','Signal|New album · 9 tracks|Save album','On air|Studio 2 · Live|Mute','Vinyl club|May pressing · 12 inch|View release']],
 ['Astronomy','eclipse','#080b14','#ffffff','#becfea','A dark continuous field holds the body in view. Keep place and time legible together.','A glow behind small type destroys its edge.',[
 'Solar eclipse|Reykjavík · 17:48|Set reminder','Mars|East · 24°|Locate','Full moon|Rises at 19:21|View path','Perseids|Peak on 12 August|Plan viewing','Orion|South · 22:15|Find stars','Aurora|Tromsø · Clear sky|Watch forecast','ISS pass|Visible for 4 min|Track','First light|05:28 local time|Set alarm','Venus|Evening · West|Locate','Saturn|Rings visible · 90×|View guide']],
 ['Commerce','shop','#efeae0','#27231d','#79441d','Keep material, price and purchase action visually associated.','A promotional badge competes with the product.',[
 'Loop stool|Oak · €240|Add to bag','Fold chair|Ash · 2 left|Reserve','Linen shirt|Natural · Size M|Choose size','Canvas bag|Olive · €68|Add to bag','Tea set|Stoneware · 4 pieces|View set','Studio desk|150 cm · Walnut|Choose finish','Reading lamp|Warm white · €118|Add to bag','Wool rug|180 × 240 cm|Check fit','Everyday cup|Ivory · 300 ml|Choose quantity','Table mirror|Brass · €92|Save']],
 ['Finance','invoice','#fcfcf9','#16211c','#1a6247','Align amounts on a shared edge. Keep identity and consequences close to the amount.','An isolated total without its recipient is unsafe to verify.',[
 'North Studio|€860 · Due 12 June|Review invoice','Travel account|€1,420 available|View activity','Transfer|€320 to M. Lu|Review details','Studio rent|€900 · Monthly|Manage payment','Receipt 043|€38 · 6 May|Download','Annual plan|€120 on 1 July|Review renewal','Card 4421|Online payments on|Manage limits','Project budget|€720 remaining|View expenses','Deposit|€250 received|View receipt','April statement|14 transactions|Download PDF']],
 ['Hospitality','hotel','#e9efeb','#163833','#285d53','Give the destination generous space while grouping dates, guests and cost.','Atmospheric copy pushes the booking terms out of view.',[
 'Havn|Bergen · 8 to 10 June|View terms','Sea room|Two guests · €480|Review stay','Late arrival|After 22:00|Notify host','Breakfast|07:00 to 10:00|Choose time','East cabin|Sleeps four · €210|View cabin','Lakeside|Check-in from 15:00|Get directions','Spa visit|Saturday · 14:00|Change slot','Suite 4|Checkout by 11:00|Extend stay','Courtyard|Table for 2 · 19:30|Reserve','Room service|Delivery in 25 min|View order']],
 ['Home','light','#171716','#f8f4e9','#f3bb72','Use light and proportion to communicate the current setting. Keep the numeric value readable.','A luminous decoration without a value makes state ambiguous.',[
 'Studio|35% · 2700 K|Preview','Kitchen|Four lights on|Switch off','Reading|Warm · 60%|Apply scene','Bedroom|20 °C · Heating|Adjust','Blinds|Half open|Close','Entry|Locked · 08:20|View log','Night mode|Starts at 22:30|Edit schedule','Living room|Air quality good|View levels','Garden|Next watering 06:00|Skip once','Hallway|Motion sensor off|Enable']],
 ['Creative work','project','#f3f3f2','#151515','#343fab','Pair the current version with the owner and next decision. Use quiet alignment to express sequence.','Progress cards duplicate the handoff state.',[
 'Orbit|Proof 03 · Ana|View change','Atlas|Version 2 · Ready|Review','Monogram|3 concepts · Leo|Compare','Contact sheet|12 frames selected|Export','Type study|Display · 56 pt|Preview','Campaign|Final cut · 01:24|Play','Studio shoot|Friday · 09:00|View call sheet','Packaging|Print proof pending|Inspect','Cover art|CMYK · 300 dpi|Download','Prototype|4 comments open|Resolve next']],
 ['Reading','reading','#faf6eb','#31291f','#823f26','Use a comfortable line length and let the title carry the hierarchy.','Multiple reading progress labels interrupt the text.',[
 'The coast|Chapter 3 · 8 min|Continue','Collected essays|Page 42 of 187|Resume','New translation|French · 2026|Read sample','Annotations|14 passages|Export','Archive|June issue · 12 articles|Browse','Field journal|Entry 07 · Iceland|Read','Evening edition|Last updated 18:30|Open','Footnote 12|Source · Page 81|View source','Summer list|5 unread books|Start next','Book club|Thursday · 20:00|View notes']],
 ['Photography','photo','#141414','#f7f7f5','#c0c9d5','Give the image the largest uninterrupted area. Keep exposure data secondary.','Tools scattered over the image hide the subject.',[
 'Frame 018|50 mm · f/2|Inspect','Night roll|36 exposures|Develop','Proof sheet|8 selects|Share','Crop|4 × 5 · Portrait|Apply','Exposure|+0.3 EV|Reset','Library|212 originals|Back up','Sunset|Golden hour · 19:42|Set reminder','Export|JPEG · 2400 px|Save copy','Portrait|Natural light · ISO 400|View original','Gallery|12 public images|Edit visibility']],
 ['Time','time','#131815','#eff9ef','#9fd9b5','Let a stable numeral anchor the screen. Give the next state a recognizable verb.','A decorative dial reduces the legibility of the countdown.',[
 'Focus|18:42 remaining|Pause','Interval|Round 3 of 5|Resume','Brussels|14:10 · CET|Add city','Morning|07:00 weekdays|Edit alarm','Stopwatch|00:46.25|Lap','Deep work|45 minutes|Start','Meeting|Starts in 8 min|Join','Break|5 minutes left|End break','Deadline|Friday · 17:00|Reschedule','Work log|3 h 20 min today|View entries']],
 ['Communication','inbox','#f2f4f8','#1a2638','#244b88','Use the sender and subject as the reading path. Place the reply where the message ends.','Repeated unread badges and summary panels split attention.',[
 'Ada Chen|Contract draft · Today|Reply','Design team|2 mentions|Read next','Voicemail|00:42 · From Ana|Play','Draft|To North Studio|Continue writing','Invitation|Review · 11:00|Respond','Newsletter|Monthly digest|Manage','Outbox|1 message pending|Retry','Release notes|Version 3 · Today|Read','Archive|12 conversations|Search','Quiet hours|Until tomorrow 08:00|Resume alerts']]
];
// Art direction stays attached to its source study. Models receive principles only.
const craft={
 rail:['Tabular figures beneath a left-aligned route','a second route heading','the narrow signal-red track'],
 record:['Square artwork above two distinct type sizes','a second playback toolbar','the sleeve’s graphic rhythm'],
 eclipse:['Centered orbital form with clear space around its rim','a caption explaining the picture','the thin corona against midnight'],
 shop:['Quiet serif title close to material and price','discount badges','the warm catalogue paper'],
 invoice:['Aligned figures with more space before commitment','a duplicate total','the rhythm of a printed ledger'],
 hotel:['Serif place name and a compact group of stay details','destination marketing','the coastal palette'],
 light:['A pool of light above a centered reading','decorative sliders','the changing warmth of the light'],
 project:['A shared left edge with the handoff below a fine rule','an unrelated project feed','the proof-sheet alignment'],
 reading:['Short lines with a generous outer margin','a second progress indicator','the editorial type scale'],
 photo:['A wide image field followed by a quiet caption','a second thumbnail of the same image','the crop and tonal contrast'],
 time:['Stable centered figures larger than their label','a duplicate countdown','the steady width of the numerals'],
 inbox:['A clear sender line with the decision beneath it','a separate unread badge','the correspondence-like spacing']
};
export const referenceStudies=collections.flatMap(([category,brand,paper,ink,accent,principle,counterexample,items])=>
 items.map((item,i)=>{
  const [object,fact,action]=item.split('|');
  const [typography,omitted,character]=craft[brand];
  const focus=brand==='time'?fact:object;
  const relationship='Keep “'+fact+'” close enough to inform “'+action+'” without repeating the label.';
  return {focus,typography,omitted,character,relationship,id:brand+'-'+(i+1),category,brand,object,fact,action,principle,counterexample,paper,ink,accent,
   task:action+' for '+object,source:'Original Functional Minimalism study',approved:false};
 }));
export function selectedStudies(brand,scope,accepted){
 return referenceStudies.filter(s=>s.brand===brand&&accepted.some(a=>a.id===s.id&&a.scope===scope&&a.brand===brand&&a.accepted===true))
  .map(s=>({...s,scope,approved:true,principle:[s.principle,s.typography+'.','Preserve '+s.character+'.','Omit '+s.omitted+'.'].join(' ')}));
}
