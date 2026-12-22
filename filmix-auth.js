/* Filmix Auth 0.1.0 — independent experimental Lampa extension; no playback. */
(function(w){
 'use strict';
 var L=w.Lampa, id='filmix_auth_personal', key=id+'_token', deviceKey=id+'_device', base='https://filmixapp.cyou/api/v2/', busy=false, initialized=false, status='', row, pending=null, generation=0;
 if(w.__filmixAuthPersonal) return; w.__filmixAuthPersonal=true;
 function tr(ua,ru){return L.Storage.get('language','uk')==='ru'?ru:ua;}
 function notify(s){status=s; if(row) row.find('.settings-param__descr').text(s); L.Noty.show(s);}
 function get(k){try{return w.localStorage.getItem(k)||'';}catch(e){return '';}}
 function put(k,v){try{if(v)w.localStorage.setItem(k,v);else w.localStorage.removeItem(k);return true;}catch(e){return false;}}
 function valid(t){return typeof t==='string' && /^[A-Za-z0-9._~+\/=\-]{8,512}$/.test(t);}
 function device(){var d=get(deviceKey);if(!d){d=L.Utils.uid(16);if(!put(deviceKey,d))throw Error('storage');}return d;}
 function request(path,t,cb){
  if(!w.fetch || !w.AbortController){cb(Error('unsupported'));return;}
  var a=new w.AbortController(), done=false, timer=w.setTimeout(function(){a.abort();finish(Error('timeout'));},10000);
  function finish(e,j){if(done)return;done=true;w.clearTimeout(timer);cb(e,j);}
  try{var params={user_dev_apk:'1.1.3',user_dev_id:device(),user_dev_name:'Lampa',user_dev_os:'Tizen',user_dev_vendor:'Samsung',user_dev_token:t||''};
   var q=Object.keys(params).map(function(k){return k+'='+encodeURIComponent(params[k]);}).join('&');
   w.fetch(base+path+'?'+q,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:a.signal}).then(function(r){if(!r.ok||r.redirected)throw Error('network');return r.json();}).then(function(j){finish(null,j);},function(){finish(Error('network'));});
  }catch(e){finish(Error('network'));}
 }
 function failure(){notify(tr('Не вдалося перевірити Filmix: HTTPS, CORS або API недоступні.','Не удалось проверить Filmix: HTTPS, CORS или API недоступны.'));}
 function profile(j){var u=j&&j.user_data;if(!u||typeof u.login!=='string'||!u.login.trim())return null;return u;}
 function yes(v){return v===true||v===1||v==='1';}
 function show(u){notify(u.login.slice(0,100)+' — '+(yes(u.is_pro_plus)?'PRO_PLUS':yes(u.is_pro)?'PRO':tr('Без PRO','Без PRO'))+(u.pro_date?' — '+String(u.pro_date).slice(0,60):''));}
 function verify(t,save){if(busy)return;if(!valid(t)){notify(tr('Некоректний токен.','Некорректный токен.'));return;}busy=true;var g=++generation;request('user_profile',t,function(e,j){if(g!==generation)return;busy=false;if(e){failure();return;}var u=profile(j);if(!u){notify(tr('Filmix не підтвердив авторизацію.','Filmix не подтвердил авторизацию.'));return;}if(save&&!put(key,t)){notify(tr('Локальне сховище недоступне.','Локальное хранилище недоступно.'));return;}if(save)pending=null;show(u);});}
 function confirm(text,fn){L.Select.show({title:text,items:[{title:tr('Скасувати','Отмена'),ok:false},{title:tr('Продовжити','Продолжить'),ok:true}],onSelect:function(i){L.Controller.toggle('settings_component');if(i.ok)fn();},onBack:function(){L.Controller.toggle('settings_component');}});}
 function consent(fn){confirm(tr('Надсилати дані лише на HTTPS filmixapp.cyou? Це неофіційно документований API.','Отправлять данные только на HTTPS filmixapp.cyou? API неофициально документирован.'),fn);}
 function addToken(){consent(function(){L.Input.edit({title:tr('Токен Filmix','Токен Filmix'),value:'',free:true},function(t){if(typeof t==='string'&&t.trim())verify(t.trim(),true);});});}
 function startDevice(){consent(function(){if(busy)return;busy=true;pending=null;var g=++generation;request('token_request','',function(e,j){if(g!==generation)return;busy=false;if(e){failure();return;}if(!j||j.status!=='ok'||!valid(j.code)||typeof j.user_code!=='string'||! /^[A-Za-z0-9]{4,12}$/.test(j.user_code)){notify(tr('Filmix не повернув код пристрою.','Filmix не вернул код устройства.'));return;}pending={token:j.code,expires:Date.now()+300000};notify(tr('Код: ','Код: ')+j.user_code+tr(' — введіть на filmix.gg/consoles, потім натисніть «Перевірити».',' — введите на filmix.gg/consoles, затем нажмите «Проверить».'));});});}
 function check(){if(pending){if(Date.now()>pending.expires){pending=null;notify(tr('Код прострочено. Додайте пристрій повторно.','Код истёк. Добавьте устройство повторно.'));return;}verify(pending.token,true);}else if(get(key)){consent(function(){verify(get(key),false);});}else notify(tr('Спочатку додайте токен або пристрій.','Сначала добавьте токен или устройство.'));}
 function publish(){var t=get(key);if(!valid(t)){notify(tr('Спочатку підтвердьте авторизацію.','Сначала подтвердите авторизацию.'));return;}confirm(tr('Передати токен у спільний ключ Lampa? Інші плагіни можуть прочитати його, зокрема проксі.','Передать токен в общий ключ Lampa? Другие плагины могут прочитать его, включая прокси.'),function(){L.Storage.set('filmix_token',t);put(id+'_shared','yes');notify(tr('Токен передано в Lampa. Сумісність інших плагінів не перевірена.','Токен передан в Lampa. Совместимость других плагинов не проверена.'));});}
 function logout(){++generation;busy=false;pending=null;var old=get(key);if(!put(key,'')){notify(tr('Не вдалося очистити сховище.','Не удалось очистить хранилище.'));return;}if(get(id+'_shared')==='yes'&&old&&L.Storage.get('filmix_token','')===old)L.Storage.set('filmix_token','');put(id+'_shared','');notify(tr('Локальний вихід. Пристрій можна відкликати на filmix.gg/consoles.','Локальный выход. Устройство можно отозвать на filmix.gg/consoles.'));}
 function button(n,label,fn,render){L.SettingsApi.addParam({component:id,param:{name:id+'_'+n,type:'button'},field:{name:label,description:n==='check'?(status||tr('Не перевірено','Не проверено')):''},onChange:fn,onRender:render});}
 function init(){if(initialized)return;if(!L||!L.SettingsApi||!L.Select||!L.Input||!L.Storage||!L.Utils||!L.Noty)return;initialized=true;L.SettingsApi.addComponent({component:id,name:'Filmix Auth',icon:'<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="5" width="38" height="38" rx="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M17 36V12H32V17H22V22H30V27H22V36Z" fill="currentColor"/></svg>'});
 button('token',tr('Додати токен Filmix','Добавить токен Filmix'),addToken);
 button('device',tr('Додати пристрій Filmix','Добавить устройство Filmix'),startDevice);
 button('check',tr('Перевірити статус підписки','Проверить статус подписки'),check,function(item){row=item;if(status)row.find('.settings-param__descr').text(status);});
 button('share',tr('Передати токен у Lampa','Передать токен в Lampa'),publish);
 button('logout',tr('Вийти','Выйти'),function(){confirm(tr('Видалити локальний токен?','Удалить локальный токен?'),logout);});
 }
 if(w.appready)init();else if(L&&L.Listener)L.Listener.follow('app',function(e){if(e.type==='ready')init();});
})(window);
