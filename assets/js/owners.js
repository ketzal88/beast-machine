/* /owners: el lobo revisa las cinco empresas y sólo frena en las que necesitan un OK. */
(function(){
  'use strict';
  var box=document.getElementById('watch');if(!box)return;
  var cos=[].slice.call(box.querySelectorAll('[data-co]')),wires=[].slice.call(box.querySelectorAll('[data-wire]'));
  var note=box.querySelector('[data-end]'),again=box.querySelector('[data-again]'),first=note.textContent;
  var calm=matchMedia('(prefers-reduced-motion:reduce)').matches,auto=!calm,timers=[],left;
  function later(f,ms){timers.push(setTimeout(f,ms))}
  function st(i,cls,txt){
    var c=cos[i],warn=!!c.querySelector('button');
    c.className=(warn?'is-warn ':'')+cls;
    var s=c.querySelector('[data-st]');s.textContent=txt||s.dataset.st;
    wires[i].setAttribute('class',cls==='wait'?'':warn&&cls!=='done'?'hot':'on');
  }
  function pulse(i){var w=wires[i];w.classList.remove('go');w.getBoundingClientRect();w.classList.add('go')}
  function done(i){
    if(cos[i].classList.contains('done')||cos[i].classList.contains('wait'))return;
    st(i,'done','Done.');pulse(i);
    if(!--left){note.textContent="That's all. The rest of Tuesday is yours.";again.hidden=false}
  }
  function tapAll(){
    if(!auto)return;
    cos.forEach(function(c,i){
      var b=c.querySelector('button');if(!b)return;
      later(function(){b.classList.add('tap')},2600+i*900);
      later(function(){b.classList.remove('tap');done(i)},2900+i*900);
    });
  }
  function run(){
    timers.forEach(clearTimeout);timers=[];
    left=box.querySelectorAll('[data-ok]').length;note.textContent=first;again.hidden=true;
    cos.forEach(function(c,i){
      if(calm)return st(i,'');
      st(i,'wait','Checking');
      later(function(){pulse(i)},900+i*550);
      later(function(){st(i,'')},1500+i*550);
    });
    if(!calm)later(tapAll,1500+cos.length*550);
  }
  function stop(){auto=false;cos.forEach(function(c){var b=c.querySelector('button');if(b)b.classList.remove('tap')})}
  box.addEventListener('click',function(e){
    if(e.target.closest('[data-again]')){auto=false;run();return}
    var b=e.target.closest('[data-ok]');if(!b)return;
    stop();timers.forEach(clearTimeout);timers=[];
    cos.forEach(function(c,i){if(c.classList.contains('wait'))st(i,'')});
    done(cos.indexOf(b.closest('[data-co]')));
    var n=box.querySelector('.is-warn:not(.done) [data-ok]')||again;n.focus({preventScroll:true});
  });
  new IntersectionObserver(function(e,o){if(e[0].isIntersecting){o.disconnect();run()}},{threshold:.3}).observe(box);
})();
