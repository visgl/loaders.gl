"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["72505"],{355230(e){function t(e,t,p){p=p||2;var f,d,x,m,v,y,_,C=t&&t.length,P=C?t[0]*p:e.length,b=i(e,0,P,p,!0),w=[];if(!b||b.next===b.prev)return w;if(C&&(b=function(e,t,s,l){var c,p,f,d,h,x=[];for(c=0,p=t.length;c<p;c++)f=t[c]*l,d=c<p-1?t[c+1]*l:e.length,(h=i(e,f,d,l,!1))===h.next&&(h.steiner=!0),x.push(function(e){var t=e,i=e;do(t.x<i.x||t.x===i.x&&t.y<i.y)&&(i=t),t=t.next;while(t!==e)return i}(h));for(x.sort(n),c=0;c<x.length;c++)s=function(e,t){var i=function(e,t){var i,o,n,s=t,l=e.x,c=e.y,p=-1/0;do{if(c<=s.y&&c>=s.next.y&&s.next.y!==s.y){var f=s.x+(c-s.y)*(s.next.x-s.x)/(s.next.y-s.y);if(f<=l&&f>p&&(p=f,n=s.x<s.next.x?s:s.next,f===l))return n}s=s.next}while(s!==t)if(!n)return null;var g,d=n,h=n.x,x=n.y,m=1/0;s=n;do{l>=s.x&&s.x>=h&&l!==s.x&&r(c<x?l:p,c,h,x,c<x?p:l,c,s.x,s.y)&&(g=Math.abs(c-s.y)/(l-s.x),u(s,e)&&(g<m||g===m&&(s.x>n.x||s.x===n.x&&(i=n,o=s,0>a(i.prev,i,o.prev)&&0>a(o.next,i,i.next))))&&(n=s,m=g)),s=s.next}while(s!==d)return n}(e,t);if(!i)return t;var n=g(i,e);return o(n,n.next),o(i,i.next)}(x[c],s);return s}(e,t,b,p)),e.length>80*p){f=x=e[0],d=m=e[1];for(var L=p;L<P;L+=p)v=e[L],y=e[L+1],v<f&&(f=v),y<d&&(d=y),v>x&&(x=v),y>m&&(m=y);_=0!==(_=Math.max(x-f,m-d))?32767/_:0}return function e(t,i,n,p,f,d,x){if(t){!x&&d&&function(e,t,i,o){var n=e;do 0===n.z&&(n.z=s(n.x,n.y,t,i,o)),n.prevZ=n.prev,n.nextZ=n.next,n=n.next;while(n!==e)n.prevZ.nextZ=null,n.prevZ=null,function(e){var t,i,o,n,s,r,a,l,c=1;do{for(i=e,e=null,s=null,r=0;i;){for(r++,o=i,a=0,t=0;t<c&&(a++,o=o.nextZ);t++);for(l=c;a>0||l>0&&o;)0!==a&&(0===l||!o||i.z<=o.z)?(n=i,i=i.nextZ,a--):(n=o,o=o.nextZ,l--),s?s.nextZ=n:e=n,n.prevZ=s,s=n;i=o}s.nextZ=null,c*=2}while(r>1)}(n)}(t,p,f,d);for(var m,v,y=t;t.prev!==t.next;){if(m=t.prev,v=t.next,d?function(e,t,i,o){var n=e.prev,l=e.next;if(a(n,e,l)>=0)return!1;for(var c=n.x,p=e.x,f=l.x,u=n.y,g=e.y,d=l.y,h=c<p?c<f?c:f:p<f?p:f,x=u<g?u<d?u:d:g<d?g:d,m=c>p?c>f?c:f:p>f?p:f,v=u>g?u>d?u:d:g>d?g:d,y=s(h,x,t,i,o),_=s(m,v,t,i,o),C=e.prevZ,P=e.nextZ;C&&C.z>=y&&P&&P.z<=_;){if(C.x>=h&&C.x<=m&&C.y>=x&&C.y<=v&&C!==n&&C!==l&&r(c,u,p,g,f,d,C.x,C.y)&&a(C.prev,C,C.next)>=0||(C=C.prevZ,P.x>=h&&P.x<=m&&P.y>=x&&P.y<=v&&P!==n&&P!==l&&r(c,u,p,g,f,d,P.x,P.y)&&a(P.prev,P,P.next)>=0))return!1;P=P.nextZ}for(;C&&C.z>=y;){if(C.x>=h&&C.x<=m&&C.y>=x&&C.y<=v&&C!==n&&C!==l&&r(c,u,p,g,f,d,C.x,C.y)&&a(C.prev,C,C.next)>=0)return!1;C=C.prevZ}for(;P&&P.z<=_;){if(P.x>=h&&P.x<=m&&P.y>=x&&P.y<=v&&P!==n&&P!==l&&r(c,u,p,g,f,d,P.x,P.y)&&a(P.prev,P,P.next)>=0)return!1;P=P.nextZ}return!0}(t,p,f,d):function(e){var t=e.prev,i=e.next;if(a(t,e,i)>=0)return!1;for(var o=t.x,n=e.x,s=i.x,l=t.y,c=e.y,p=i.y,f=o<n?o<s?o:s:n<s?n:s,u=l<c?l<p?l:p:c<p?c:p,g=o>n?o>s?o:s:n>s?n:s,d=l>c?l>p?l:p:c>p?c:p,h=i.next;h!==t;){if(h.x>=f&&h.x<=g&&h.y>=u&&h.y<=d&&r(o,l,n,c,s,p,h.x,h.y)&&a(h.prev,h,h.next)>=0)return!1;h=h.next}return!0}(t)){i.push(m.i/n|0),i.push(t.i/n|0),i.push(v.i/n|0),h(t),t=v.next,y=v.next;continue}if((t=v)===y){x?1===x?e(t=function(e,t,i){var n=e;do{var s=n.prev,r=n.next.next;!l(s,r)&&c(s,n,n.next,r)&&u(s,r)&&u(r,s)&&(t.push(s.i/i|0),t.push(n.i/i|0),t.push(r.i/i|0),h(n),h(n.next),n=e=r),n=n.next}while(n!==e)return o(n)}(o(t),i,n),i,n,p,f,d,2):2===x&&function(t,i,n,s,r,p){var f=t;do{for(var d,h,x=f.next.next;x!==f.prev;){if(f.i!==x.i&&(d=f,h=x,d.next.i!==h.i&&d.prev.i!==h.i&&!function(e,t){var i=e;do{if(i.i!==e.i&&i.next.i!==e.i&&i.i!==t.i&&i.next.i!==t.i&&c(i,i.next,e,t))return!0;i=i.next}while(i!==e)return!1}(d,h)&&(u(d,h)&&u(h,d)&&function(e,t){var i=e,o=!1,n=(e.x+t.x)/2,s=(e.y+t.y)/2;do i.y>s!=i.next.y>s&&i.next.y!==i.y&&n<(i.next.x-i.x)*(s-i.y)/(i.next.y-i.y)+i.x&&(o=!o),i=i.next;while(i!==e)return o}(d,h)&&(a(d.prev,d,h.prev)||a(d,h.prev,h))||l(d,h)&&a(d.prev,d,d.next)>0&&a(h.prev,h,h.next)>0))){var m=g(f,x);f=o(f,f.next),m=o(m,m.next),e(f,i,n,s,r,p,0),e(m,i,n,s,r,p,0);return}x=x.next}f=f.next}while(f!==t)}(t,i,n,p,f,d):e(o(t),i,n,p,f,d,1);break}}}}(b,w,p,f,d,_,0),w}function i(e,t,i,o,n){var s,r;if(n===m(e,t,i,o)>0)for(s=t;s<i;s+=o)r=d(s,e[s],e[s+1],r);else for(s=i-o;s>=t;s-=o)r=d(s,e[s],e[s+1],r);return r&&l(r,r.next)&&(h(r),r=r.next),r}function o(e,t){if(!e)return e;t||(t=e);var i,o=e;do if(i=!1,!o.steiner&&(l(o,o.next)||0===a(o.prev,o,o.next))){if(h(o),(o=t=o.prev)===o.next)break;i=!0}else o=o.next;while(i||o!==t)return t}function n(e,t){return e.x-t.x}function s(e,t,i,o,n){return(e=((e=((e=((e=((e=(e-i)*n|0)|e<<8)&0xff00ff)|e<<4)&0xf0f0f0f)|e<<2)&0x33333333)|e<<1)&0x55555555)|(t=((t=((t=((t=((t=(t-o)*n|0)|t<<8)&0xff00ff)|t<<4)&0xf0f0f0f)|t<<2)&0x33333333)|t<<1)&0x55555555)<<1}function r(e,t,i,o,n,s,r,a){return(n-r)*(t-a)>=(e-r)*(s-a)&&(e-r)*(o-a)>=(i-r)*(t-a)&&(i-r)*(s-a)>=(n-r)*(o-a)}function a(e,t,i){return(t.y-e.y)*(i.x-t.x)-(t.x-e.x)*(i.y-t.y)}function l(e,t){return e.x===t.x&&e.y===t.y}function c(e,t,i,o){var n=f(a(e,t,i)),s=f(a(e,t,o)),r=f(a(i,o,e)),l=f(a(i,o,t));return!!(n!==s&&r!==l||0===n&&p(e,i,t)||0===s&&p(e,o,t)||0===r&&p(i,e,o)||0===l&&p(i,t,o))}function p(e,t,i){return t.x<=Math.max(e.x,i.x)&&t.x>=Math.min(e.x,i.x)&&t.y<=Math.max(e.y,i.y)&&t.y>=Math.min(e.y,i.y)}function f(e){return e>0?1:e<0?-1:0}function u(e,t){return 0>a(e.prev,e,e.next)?a(e,t,e.next)>=0&&a(e,e.prev,t)>=0:0>a(e,t,e.prev)||0>a(e,e.next,t)}function g(e,t){var i=new x(e.i,e.x,e.y),o=new x(t.i,t.x,t.y),n=e.next,s=t.prev;return e.next=t,t.prev=e,i.next=n,n.prev=i,o.next=i,i.prev=o,s.next=o,o.prev=s,o}function d(e,t,i,o){var n=new x(e,t,i);return o?(n.next=o.next,n.prev=o,o.next.prev=n,o.next=n):(n.prev=n,n.next=n),n}function h(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function x(e,t,i){this.i=e,this.x=t,this.y=i,this.prev=null,this.next=null,this.z=0,this.prevZ=null,this.nextZ=null,this.steiner=!1}function m(e,t,i,o){for(var n=0,s=t,r=i-o;s<i;s+=o)n+=(e[r]-e[s])*(e[s+1]+e[r+1]),r=s;return n}e.exports=t,e.exports.default=t,t.deviation=function(e,t,i,o){var n=t&&t.length,s=n?t[0]*i:e.length,r=Math.abs(m(e,0,s,i));if(n)for(var a=0,l=t.length;a<l;a++){var c=t[a]*i,p=a<l-1?t[a+1]*i:e.length;r-=Math.abs(m(e,c,p,i))}var f=0;for(a=0;a<o.length;a+=3){var u=o[a]*i,g=o[a+1]*i,d=o[a+2]*i;f+=Math.abs((e[u]-e[d])*(e[g+1]-e[u+1])-(e[u]-e[g])*(e[d+1]-e[u+1]))}return 0===r&&0===f?0:Math.abs((f-r)/r)},t.flatten=function(e){for(var t=e[0][0].length,i={vertices:[],holes:[],dimensions:t},o=0,n=0;n<e.length;n++){for(var s=0;s<e[n].length;s++)for(var r=0;r<t;r++)i.vertices.push(e[n][s][r]);n>0&&(o+=e[n-1].length,i.holes.push(o))}return i}},551236(e,t,i){i.d(t,{A:()=>O});var o=i(259452),n=i(370327),s=i(614441),r=i(294131),a=i(206053),l=i(597506),c=i(586982),p=i(682759),f=i(946731),u=i(948314),g=i(563744);let d={circle:{type:p.A,props:{filled:"filled",stroked:"stroked",lineWidthMaxPixels:"lineWidthMaxPixels",lineWidthMinPixels:"lineWidthMinPixels",lineWidthScale:"lineWidthScale",lineWidthUnits:"lineWidthUnits",pointRadiusMaxPixels:"radiusMaxPixels",pointRadiusMinPixels:"radiusMinPixels",pointRadiusScale:"radiusScale",pointRadiusUnits:"radiusUnits",pointAntialiasing:"antialiasing",pointBillboard:"billboard",getFillColor:"getFillColor",getLineColor:"getLineColor",getLineWidth:"getLineWidth",getPointRadius:"getRadius"}},icon:{type:c.A,props:{iconAtlas:"iconAtlas",iconMapping:"iconMapping",iconSizeMaxPixels:"sizeMaxPixels",iconSizeMinPixels:"sizeMinPixels",iconSizeScale:"sizeScale",iconSizeUnits:"sizeUnits",iconAlphaCutoff:"alphaCutoff",iconBillboard:"billboard",getIcon:"getIcon",getIconAngle:"getAngle",getIconColor:"getColor",getIconPixelOffset:"getPixelOffset",getIconSize:"getSize"}},text:{type:f.A,props:{textSizeMaxPixels:"sizeMaxPixels",textSizeMinPixels:"sizeMinPixels",textSizeScale:"sizeScale",textSizeUnits:"sizeUnits",textBackground:"background",textBackgroundPadding:"backgroundPadding",textFontFamily:"fontFamily",textFontWeight:"fontWeight",textLineHeight:"lineHeight",textMaxWidth:"maxWidth",textOutlineColor:"outlineColor",textOutlineWidth:"outlineWidth",textWordBreak:"wordBreak",textCharacterSet:"characterSet",textBillboard:"billboard",textFontSettings:"fontSettings",getText:"getText",getTextAngle:"getAngle",getTextColor:"getColor",getTextPixelOffset:"getPixelOffset",getTextSize:"getSize",getTextAnchor:"getTextAnchor",getTextAlignmentBaseline:"getAlignmentBaseline",getTextBackgroundColor:"getBackgroundColor",getTextBorderColor:"getBorderColor",getTextBorderWidth:"getBorderWidth"}}},h={type:u.A,props:{lineWidthUnits:"widthUnits",lineWidthScale:"widthScale",lineWidthMinPixels:"widthMinPixels",lineWidthMaxPixels:"widthMaxPixels",lineJointRounded:"jointRounded",lineCapRounded:"capRounded",lineMiterLimit:"miterLimit",lineBillboard:"billboard",lineAntialiasing:"antialiasing",getLineColor:"getColor",getLineWidth:"getWidth"}},x={type:g.A,props:{extruded:"extruded",filled:"filled",wireframe:"wireframe",elevationScale:"elevationScale",material:"material",_full3d:"_full3d",getElevation:"getElevation",getFillColor:"getFillColor",getLineColor:"getLineColor"}};function m({type:e,props:t}){let i={};for(let o in t){let n=e.defaultProps[t[o]];i[o]=n?.type==="accessor"?{...n,arrow:o.endsWith("Color")?"row-color":"row"}:n}return i}function v(e){if(!Array.isArray(e))return e;let t=[];return(0,l.I)(e,t,0,4),t}function y(e,t,i,o){let{transitions:n,updateTriggers:s}=e.props,r=Object.getPrototypeOf(e.props),a={updateTriggers:{},transitions:n&&{[i]:n.geometry}};for(let i in t){let l=t[i],c=e.props[i];if(i.startsWith("get")){let t=i.endsWith("Color")&&o&&c!==r[i];if(c=e.getSubLayerAccessor(c),t)if("function"==typeof c){let e=c;c=(t,i)=>v(e(t,i))}else c=v(c);let p=s[i];a.updateTriggers[l]=t&&"function"==typeof c?[t,...Array.isArray(p)?p:[p]]:p,n&&(a.transitions[l]=n[i])}"textOutlineColor"===i&&o&&c!==r[i]&&(c=v(c)),a[l]=c}return a}var _=i(603459);function C(e,t,i={}){let o={pointFeatures:[],lineFeatures:[],polygonFeatures:[],polygonOutlineFeatures:[]},{startRow:n=0,endRow:s=e.length}=i;for(let i=n;i<s;i++){let n=e[i],{geometry:s}=n;if(s)if("GeometryCollection"===s.type){_.A.assert(Array.isArray(s.geometries),"GeoJSON does not have geometries array");let{geometries:e}=s;for(let s=0;s<e.length;s++)P(e[s],o,t,n,i)}else P(s,o,t,n,i)}return o}function P(e,t,i,o,n){let{type:s,coordinates:r}=e,{pointFeatures:a,lineFeatures:l,polygonFeatures:c,polygonOutlineFeatures:p}=t;if(!function(e,t){let i=b[e];for(_.A.assert(i,`Unknown GeoJSON type ${e}`);t&&--i>0;)t=t[0];return t&&Number.isFinite(t[0])}(s,r))return void _.A.warn(`${s} coordinates are malformed`)();switch(s){case"Point":a.push(i({geometry:e},o,n));break;case"MultiPoint":r.forEach(e=>{a.push(i({geometry:{type:"Point",coordinates:e}},o,n))});break;case"LineString":l.push(i({geometry:e},o,n));break;case"MultiLineString":r.forEach(e=>{l.push(i({geometry:{type:"LineString",coordinates:e}},o,n))});break;case"Polygon":c.push(i({geometry:e},o,n)),r.forEach(e=>{p.push(i({geometry:{type:"LineString",coordinates:e}},o,n))});break;case"MultiPolygon":r.forEach(e=>{c.push(i({geometry:{type:"Polygon",coordinates:e}},o,n)),e.forEach(e=>{p.push(i({geometry:{type:"LineString",coordinates:e}},o,n))})})}}let b={Point:1,MultiPoint:2,LineString:2,MultiLineString:3,Polygon:3,MultiPolygon:4};function w(){return{points:{},lines:{},polygons:{},polygonsOutline:{}}}function L(e){return e.geometry.coordinates}let I=["points","linestrings","polygons"],S={...m(d.circle),...m(d.icon),...m(d.text),...m(h),...m(x),stroked:!0,filled:!0,extruded:!1,wireframe:!1,_full3d:!1,iconAtlas:{type:"object",value:null},iconMapping:{type:"object",value:{}},getIcon:{type:"accessor",arrow:"row",value:e=>e.properties.icon},getText:{type:"accessor",arrow:"row",value:e=>e.properties.text},pointType:"circle"};class z extends o.A{initializeState(){this.state={layerProps:{},features:{},featuresDiff:{}}}updateState({props:e,changeFlags:t}){if(!t.dataChanged)return;let{data:i}=this.props,o=i&&"points"in i&&"polygons"in i&&"lines"in i;this.setState({binary:o}),o?this._updateStateBinary({props:e,changeFlags:t}):this._updateStateJSON({props:e,changeFlags:t})}_updateStateBinary({props:e,changeFlags:t}){let i=function(e){let t=w(),{points:i,lines:o,polygons:n}=e,s=function(e){let t={points:null,lines:null,polygons:null};for(let i in t){let o=e[i].globalFeatureIds.value;t[i]=new Uint32Array(o)}return t}(e);t.points.data={length:i.positions.value.length/i.positions.size,attributes:{...i.attributes,getPosition:i.positions,rowIndexes:{size:1,type:"uint32",value:s.points}},properties:i.properties,numericProps:i.numericProps,featureIds:i.featureIds},t.lines.data={length:o.pathIndices.value.length-1,startIndices:o.pathIndices.value,attributes:{...o.attributes,getPath:o.positions,rowIndexes:{size:1,type:"uint32",value:s.lines}},properties:o.properties,numericProps:o.numericProps,featureIds:o.featureIds},t.lines._pathType="open";let r=Array(n.positions.value.length/n.positions.size).fill(1);for(let e of n.primitivePolygonIndices.value)r[e-1]=0;return t.polygons.data={length:n.polygonIndices.value.length-1,startIndices:n.polygonIndices.value,attributes:{...n.attributes,getPolygon:n.positions,instanceVertexValid:{size:1,value:new Uint16Array(r)},rowIndexes:{size:1,type:"uint32",value:s.polygons}},properties:n.properties,numericProps:n.numericProps,featureIds:n.featureIds},t.polygons._normalize=!1,n.triangles&&(t.polygons.data.attributes.indices=n.triangles.value),t.polygonsOutline.data={length:n.primitivePolygonIndices.value.length-1,startIndices:n.primitivePolygonIndices.value,attributes:{...n.attributes,getPath:n.positions,rowIndexes:{size:1,type:"uint32",value:s.polygons}},properties:n.properties,numericProps:n.numericProps,featureIds:n.featureIds},t.polygonsOutline._pathType="open",t}(e.data);this.setState({layerProps:i})}_updateStateJSON({props:e,changeFlags:t}){let i=(0,n._h)(e.data)?function(e){let t=e.schema.fields.find(e=>(0,s.RF)(e)?.encoding);if(!t){if(!e.numRows)return[];throw Error("GeoJsonLayer requires a GeoArrow geometry column")}let{encoding:i}=(0,s.RF)(t),o=e.getChild(t.name);return Array.from({length:e.numRows},(t,n)=>({type:"Feature",geometry:(0,r.z6)(o,n,i),properties:e.get(n)}))}(e.data):function(e){if(Array.isArray(e))return e;switch(_.A.assert(e.type,"GeoJSON does not have type"),e.type){case"Feature":return[e];case"FeatureCollection":return _.A.assert(Array.isArray(e.features),"GeoJSON does not have features array"),e.features;default:return[{geometry:e}]}}(e.data),o=this.getSubLayerRow.bind(this),l={},c={};if(Array.isArray(t.dataChanged)){let e=this.state.features;for(let t in e)l[t]=e[t].slice(),c[t]=[];for(let n of t.dataChanged){let t=C(i,o,n);for(let i in e)c[i].push((0,a.J)({data:l[i],getIndex:e=>e.__source.index,dataRange:n,replace:t[i]}))}}else l=C(i,o);let p=function(e,t){let i=w(),{pointFeatures:o,lineFeatures:n,polygonFeatures:s,polygonOutlineFeatures:r}=e;return i.points.data=o,i.points._dataDiff=t.pointFeatures&&(()=>t.pointFeatures),i.points.getPosition=L,i.lines.data=n,i.lines._dataDiff=t.lineFeatures&&(()=>t.lineFeatures),i.lines.getPath=L,i.polygons.data=s,i.polygons._dataDiff=t.polygonFeatures&&(()=>t.polygonFeatures),i.polygons.getPolygon=L,i.polygonsOutline.data=r,i.polygonsOutline._dataDiff=t.polygonOutlineFeatures&&(()=>t.polygonOutlineFeatures),i.polygonsOutline.getPath=L,i}(l,c);this.setState({features:l,featuresDiff:c,layerProps:p})}getPickingInfo(e){let t=super.getPickingInfo(e),{index:i,sourceLayer:o}=t;return t.featureType=I.find(e=>o.id.startsWith(`${this.id}-${e}-`)),i>=0&&o.id.startsWith(`${this.id}-points-text`)&&this.state.binary&&(t.index=this.props.data.points.globalFeatureIds.value[i]),t}_updateAutoHighlight(e){let t=`${this.id}-points-`,i="points"===e.featureType;for(let o of this.getSubLayers())o.id.startsWith(t)===i&&o.updateAutoHighlight(e)}_renderPolygonLayer(){let{extruded:e,wireframe:t}=this.props,{layerProps:i}=this.state,o="polygons-fill",n=this.shouldRenderSubLayer(o,i.polygons?.data)&&this.getSubLayerClass(o,x.type);if(n){let s=y(this,x.props,"getPolygon",this.usesNormalizedColors()),r=e&&t;return r||delete s.getLineColor,s.updateTriggers.lineColors=r,new n(s,this.getSubLayerProps({id:o,updateTriggers:s.updateTriggers}),i.polygons)}return null}_renderLineLayers(){let{extruded:e,stroked:t}=this.props,{layerProps:i}=this.state,o="polygons-stroke",n="linestrings",s=!e&&t&&this.shouldRenderSubLayer(o,i.polygonsOutline?.data)&&this.getSubLayerClass(o,h.type),r=this.shouldRenderSubLayer(n,i.lines?.data)&&this.getSubLayerClass(n,h.type);if(s||r){let e=y(this,h.props,"getPath",this.usesNormalizedColors());return[s&&new s(e,this.getSubLayerProps({id:o,updateTriggers:e.updateTriggers}),i.polygonsOutline),r&&new r(e,this.getSubLayerProps({id:n,updateTriggers:e.updateTriggers}),i.lines)]}return null}_renderPointLayers(){let{pointType:e}=this.props,{layerProps:t,binary:i}=this.state,{highlightedObjectIndex:o}=this.props;!i&&Number.isFinite(o)&&(o=t.points.data.findIndex(e=>e.__source.index===o));let n=new Set(e.split("+")),s=[];for(let e of n){let n=`points-${e}`,r=d[e],a=r&&this.shouldRenderSubLayer(n,t.points?.data)&&this.getSubLayerClass(n,r.type);if(a){let l=y(this,r.props,"getPosition",this.usesNormalizedColors()),c=t.points;if("text"===e&&i){let{rowIndexes:e,...t}=c.data.attributes;c={...c,data:{...c.data,attributes:t}}}s.push(new a(l,this.getSubLayerProps({id:n,updateTriggers:l.updateTriggers,highlightedObjectIndex:o}),c))}}return s}renderLayers(){let{extruded:e}=this.props,t=this._renderPolygonLayer();return[!e&&t,this._renderLineLayers(),this._renderPointLayers(),e&&t]}getSubLayerAccessor(e){let{binary:t}=this.state;return t&&"function"==typeof e?(t,i)=>{let{data:o,index:n}=i;return e(function(e,t){if(!e)return null;let i="startIndices"in e?e.startIndices[t]:t,o=e.featureIds.value[i];return -1!==i?function(e,t,i){let o={properties:{...e.properties[t]}};for(let t in e.numericProps)o.properties[t]=e.numericProps[t].value[i];return o}(e,o,i):null}(o,n),i)}:super.getSubLayerAccessor(e)}}z.layerName="GeoJsonLayer",z.defaultProps=S;let O=z},586982(e,t,i){i.d(t,{A:()=>R});var o=i(104785),n=i(591222),s=i(284175),r=i(846487),a=i(119754),l=i(60608),c=i(609350),p=i(188599),f=i(603459),u=i(588867),g=i(159448),d=i(843874);let h=`\
layout(std140) uniform iconUniforms {
  float sizeScale;
  vec2 iconsTextureDim;
  float sizeBasis;
  float sizeMinPixels;
  float sizeMaxPixels;
  bool billboard;
  highp int sizeUnits;
  float alphaCutoff;
  highp uint rowIndexOffset;
} icon;
`,x={name:"icon",vs:h,fs:h,uniformTypes:{sizeScale:"f32",iconsTextureDim:"vec2<f32>",sizeBasis:"f32",sizeMinPixels:"f32",sizeMaxPixels:"f32",billboard:"i32",sizeUnits:"i32",alphaCutoff:"f32",rowIndexOffset:"u32"}},m=`\
#version 300 es
#define SHADER_NAME icon-layer-vertex-shader
in vec2 positions;
in vec3 instancePositions;
in vec3 instancePositions64Low;
in float instanceSizes;
in float instanceAngles;
in vec4 instanceColors;
#ifdef USE_ROW_INDEXES
in float rowIndexes;
#endif
in vec4 instanceIconFrames;
in float instanceColorModes;
in vec2 instanceOffsets;
in vec2 instancePixelOffset;
out float vColorMode;
out vec4 vColor;
out vec2 vTextureCoords;
out vec2 uv;
vec2 rotate_by_angle(vec2 vertex, float angle) {
float angle_radian = angle * PI / 180.0;
float cos_angle = cos(angle_radian);
float sin_angle = sin(angle_radian);
mat2 rotationMatrix = mat2(cos_angle, -sin_angle, sin_angle, cos_angle);
return rotationMatrix * vertex;
}
void main(void) {
geometry.worldPosition = instancePositions;
geometry.uv = positions;
#ifdef USE_ROW_INDEXES
geometry.pickingColor = picking_getPickingColorFromIndex(rowIndexes);
#else
geometry.pickingColor = picking_getPickingColorFromIndex(uint(gl_InstanceID) + icon.rowIndexOffset);
#endif
uv = positions;
vec2 iconSize = instanceIconFrames.zw;
float sizePixels = clamp(
project_size_to_pixel(instanceSizes * icon.sizeScale, icon.sizeUnits),
icon.sizeMinPixels, icon.sizeMaxPixels
);
float iconConstraint = icon.sizeBasis == 0.0 ? iconSize.x : iconSize.y;
float instanceScale = iconConstraint == 0.0 ? 0.0 : sizePixels / iconConstraint;
vec2 pixelOffset = positions / 2.0 * iconSize + instanceOffsets;
pixelOffset = rotate_by_angle(pixelOffset, instanceAngles) * instanceScale;
pixelOffset += instancePixelOffset;
pixelOffset.y *= -1.0;
if (icon.billboard)  {
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, vec3(0.0), geometry.position);
gl_Position = project_globe_billboard_clipspace(gl_Position, geometry.position.xyz);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
vec3 offset = vec3(pixelOffset, 0.0);
DECKGL_FILTER_SIZE(offset, geometry);
gl_Position.xy += project_pixel_size_to_clipspace(offset.xy);
if (project_globe_is_occluded(geometry.position.xyz)) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
} else {
vec3 offset_common = vec3(project_pixel_size(pixelOffset), 0.0);
DECKGL_FILTER_SIZE(offset_common, geometry);
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, offset_common, geometry.position);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
}
vTextureCoords = mix(
instanceIconFrames.xy,
instanceIconFrames.xy + iconSize,
(positions.xy + 1.0) / 2.0
) / icon.iconsTextureDim;
vColor = instanceColors;
DECKGL_FILTER_COLOR(vColor, geometry);
vColorMode = instanceColorModes;
}
`,v=`\
#version 300 es
#define SHADER_NAME icon-layer-fragment-shader
precision highp float;
uniform sampler2D iconsTexture;
in float vColorMode;
in vec4 vColor;
in vec2 vTextureCoords;
in vec2 uv;
out vec4 fragColor;
void main(void) {
geometry.uv = uv;
vec4 texColor = texture(iconsTexture, vTextureCoords);
vec3 color = mix(texColor.rgb, vColor.rgb, vColorMode);
float a = texColor.a * layer.opacity * vColor.a;
if (a < icon.alphaCutoff) {
discard;
}
fragColor = vec4(color, a);
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,y=`\
struct IconUniforms {
  sizeScale: f32,
  iconsTextureDim: vec2<f32>,
  sizeBasis: f32,
  sizeMinPixels: f32,
  sizeMaxPixels: f32,
  billboard: i32,
  sizeUnits: i32,
  alphaCutoff: f32,
  rowIndexOffset: u32
};

@group(0) @binding(auto) var<uniform> icon: IconUniforms;
@group(0) @binding(auto) var iconsTexture : texture_2d<f32>;
@group(0) @binding(auto) var iconsTextureSampler : sampler;

fn rotate_by_angle(vertex: vec2<f32>, angle_deg: f32) -> vec2<f32> {
  let angle_radian = angle_deg * PI / 180.0;
  let c = cos(angle_radian);
  let s = sin(angle_radian);
  // Same column order as the GLSL mat2(c, -s, s, c), so that both backends turn icons the same way
  let rotation = mat2x2<f32>(vec2<f32>(c, -s), vec2<f32>(s, c));
  return rotation * vertex;
}

struct Attributes {
  @builtin(instance_index) instanceIndex : u32,
  @location(0) positions: vec2<f32>,

  @location(1) instancePositions: vec3<f32>,
  @location(2) instancePositions64Low: vec3<f32>,
  @location(3) instanceSizes: f32,
  @location(4) instanceAngles: f32,
  @location(5) instanceColors: vec4<f32>,
  @location(6) instanceIconFrames: vec4<f32>,
  @location(7) instanceColorModes: f32,
  @location(8) instanceOffsets: vec2<f32>,
  @location(9) instancePixelOffset: vec2<f32>,
  PICKING_COLOR_ATTRIBUTE
};

struct Varyings {
  @builtin(position) position: vec4<f32>,

  @location(0) vColorMode: f32,
  @location(1) vColor: vec4<f32>,
  @location(2) vTextureCoords: vec2<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(inp: Attributes) -> Varyings {
  // write geometry fields used by filters + FS
  geometry.worldPosition = inp.instancePositions;
  geometry.uv = inp.positions;
  geometry.pickingColor = PICKING_COLOR_VALUE;

  var outp: Varyings;
  outp.uv = inp.positions;

  let iconSize = inp.instanceIconFrames.zw;

  // convert size in meters to pixels, then clamp
  let sizePixels = clamp(
    project_unit_size_to_pixel(inp.instanceSizes * icon.sizeScale, icon.sizeUnits),
    icon.sizeMinPixels, icon.sizeMaxPixels
  );

  // scale icon height to match instanceSize
  let iconConstraint = select(iconSize.y, iconSize.x, icon.sizeBasis == 0.0);
  let instanceScale = select(sizePixels / iconConstraint, 0.0, iconConstraint == 0.0);

  // scale and rotate vertex in "pixel" units; then add per-instance pixel offset
  var pixelOffset = inp.positions / 2.0 * iconSize + inp.instanceOffsets;
  pixelOffset = rotate_by_angle(pixelOffset, inp.instanceAngles) * instanceScale;
  pixelOffset = pixelOffset + inp.instancePixelOffset;
  pixelOffset.y = pixelOffset.y * -1.0;

  if (icon.billboard != 0) {
    let anchorCommon = project_position_vec3_f64(inp.instancePositions, inp.instancePositions64Low);
    geometry.position = vec4<f32>(anchorCommon, 1.0);
    var pos = project_position_to_clipspace(inp.instancePositions, inp.instancePositions64Low, vec3<f32>(0.0)); // TODO, &geometry.position);
    pos = project_globe_billboard_clipspace(pos, anchorCommon);
    // DECKGL_FILTER_GL_POSITION(pos, geometry);

    var offset = vec3<f32>(pixelOffset, 0.0);
    DECKGL_FILTER_SIZE(&offset, geometry);
    let clipOffset = project_pixel_size_to_clipspace(offset.xy);
    pos = vec4<f32>(pos.x + clipOffset.x, pos.y + clipOffset.y, pos.z, pos.w);
    // Hide icons whose anchor is behind the globe; culling handles non-billboard icons
    if (project_globe_is_occluded(anchorCommon)) {
      pos = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    }
    outp.position = pos;
  } else {
    var offset_common = vec3<f32>(project_pixel_size_vec2(pixelOffset), 0.0);
    DECKGL_FILTER_SIZE(&offset_common, geometry);
    let projected = project_position_to_clipspace_and_commonspace(inp.instancePositions, inp.instancePositions64Low, offset_common);
    geometry.position = projected.commonPosition;
    var pos = projected.clipPosition;
    // DECKGL_FILTER_GL_POSITION(pos, geometry);
    outp.position = pos;
  }

  let uvMix = (inp.positions.xy + vec2<f32>(1.0, 1.0)) * 0.5;
  outp.vTextureCoords = mix(inp.instanceIconFrames.xy, inp.instanceIconFrames.xy + iconSize, uvMix) / icon.iconsTextureDim;

  outp.vColor = inp.instanceColors;
  // DECKGL_FILTER_COLOR(outp.vColor, geometry);

  outp.vColorMode = inp.instanceColorModes;
  outp.pickingColor = geometry.pickingColor;

  DECKGL_FILTER_GL_POSITION(&outp.position, geometry);

  return outp;
}

@fragment
fn fragmentMain(inp: Varyings) -> @location(0) vec4<f32> {
  // expose to deck.gl filter injection targets
  geometry.uv = inp.uv;
  fragmentGeometry.uv = geometry.uv;

  let texColor = textureSample(iconsTexture, iconsTextureSampler, inp.vTextureCoords);

  // if colorMode == 0, use pixel color from the texture
  // if colorMode == 1 (or picking), use texture as transparency mask
  let rgb = mix(texColor.rgb, inp.vColor.rgb, inp.vColorMode);
  let a = texColor.a * layer.opacity * inp.vColor.a;

  if (a < icon.alphaCutoff) {
    discard;
  }

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(inp.pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(inp.pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(inp.pickingColor, inp.position);
  }

  var fragColor = vec4<f32>(rgb, a);

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(inp.pickingColor - highlightedObjectColor))) {
      let highLightAlpha = picking.highlightColor.a;
      let blendedAlpha = highLightAlpha + fragColor.a * (1.0 - highLightAlpha);
      if (blendedAlpha > 0.0) {
        let highLightRatio = highLightAlpha / blendedAlpha;
        fragColor = vec4<f32>(
          mix(fragColor.rgb, picking.highlightColor.rgb, highLightRatio),
          blendedAlpha
        );
      } else {
        fragColor = vec4<f32>(fragColor.rgb, 0.0);
      }
    }
  }

  DECKGL_FILTER_COLOR(&fragColor, fragmentGeometry);
  return deckgl_premultiplied_alpha(fragColor);
}
`;var _=i(858682),C=i(953439);let P=()=>{},b={minFilter:"linear",mipmapFilter:"linear",magFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"},w={x:0,y:0,width:0,height:0};function L(e){return e&&(e.id||e.url)}function I(e){let{device:t}=e;"webgl"===t.type?e.generateMipmapsWebGL():"webgpu"===t.type&&t.generateMipmapsWebGPU(e)}function S(e,t,i){for(let o=0;o<t.length;o++){let{icon:n,xOffset:s}=t[o];e[L(n)]={...n,x:s,y:i}}}class z{constructor(e,{onUpdate:t=P,onError:i=P}){this._loadOptions=null,this._texture=null,this._externalTexture=null,this._mapping={},this._samplerParameters=null,this._pendingCount=0,this._autoPacking=!1,this._xOffset=0,this._yOffset=0,this._rowHeight=0,this._buffer=4,this._canvasWidth=1024,this._canvasHeight=0,this._canvas=null,this.device=e,this.onUpdate=t,this.onError=i}finalize(){this._texture?.destroy(),this._texture=null}getTexture(){return this._texture||this._externalTexture}getIconMapping(e){let t=this._autoPacking?L(e):e;return this._mapping[t]||w}setProps({loadOptions:e,autoPacking:t,iconAtlas:i,iconMapping:o,textureParameters:n}){e&&(this._loadOptions=e),void 0!==t&&(this._autoPacking=t),o&&(this._mapping=o),i&&(this._texture?.destroy(),this._texture=null,this._externalTexture=i),n&&(this._samplerParameters=n)}get isLoaded(){return 0===this._pendingCount}packIcons(e,t){if(!this._autoPacking||"u"<typeof document)return;let i=Object.values(function(e,t,i){if(!e||!t)return null;i=i||{};let o={},{iterable:n,objectInfo:s}=(0,C.X)(e);for(let e of n){s.index++;let n=t(e,s),r=L(n);if(!n)throw Error("Icon is missing.");if(!n.url)throw Error("Icon url is missing.");o[r]||i[r]&&n.url===i[r].url||(o[r]={...n,source:e,sourceIndex:s.index})}return o}(e,t,this._mapping)||{});if(i.length>0){let{mapping:e,xOffset:t,yOffset:o,rowHeight:n,canvasHeight:s}=function({icons:e,buffer:t,mapping:i={},xOffset:o=0,yOffset:n=0,rowHeight:s=0,canvasWidth:r}){let a=[];for(let l=0;l<e.length;l++){let c=e[l];if(!i[L(c)]){let{height:e,width:l}=c;o+l+t>r&&(S(i,a,n),o=0,n=s+n+t,s=0,a=[]),a.push({icon:c,xOffset:o}),o=o+l+t,s=Math.max(s,e)}}return a.length>0&&S(i,a,n),{mapping:i,rowHeight:s,xOffset:o,yOffset:n,canvasWidth:r,canvasHeight:Math.pow(2,Math.ceil(Math.log2(s+n+t)))}}({icons:i,buffer:this._buffer,canvasWidth:this._canvasWidth,mapping:this._mapping,rowHeight:this._rowHeight,xOffset:this._xOffset,yOffset:this._yOffset});this._rowHeight=n,this._mapping=e,this._xOffset=t,this._yOffset=o,this._canvasHeight=s,this._texture||(this._texture=this.device.createTexture({format:"rgba8unorm",data:null,width:this._canvasWidth,height:this._canvasHeight,sampler:this._samplerParameters||b,mipLevels:this.device.getMipLevelCount(this._canvasWidth,this._canvasHeight)})),this._texture.height!==this._canvasHeight&&(this._texture=function(e,t,i,o){let{width:n,height:s,device:r}=e,a=r.createTexture({format:"rgba8unorm",width:t,height:i,sampler:o,mipLevels:r.getMipLevelCount(t,i)}),l=r.createCommandEncoder();l.copyTextureToTexture({sourceTexture:e,destinationTexture:a,width:n,height:s});let c=l.finish();return r.submit(c),I(a),e.destroy(),a}(this._texture,this._canvasWidth,this._canvasHeight,this._samplerParameters||b)),this.onUpdate(!0),this._canvas=this._canvas||document.createElement("canvas"),this._loadIcons(i)}}_loadIcons(e){let t=this._canvas.getContext("2d",{willReadFrequently:!0});for(let i of e){let e=L(i),o=this._mapping[e];this._pendingCount++,(0,_.H)(i.url,this._loadOptions).then(i=>{if(!this._texture||this._mapping[e]!==o)return;let{x:n,y:s,width:r,height:a}=o,{image:l,width:c,height:p}=function(e,t,i,o){let n=Math.min(i/t.width,o/t.height),s=Math.floor(t.width*n),r=Math.floor(t.height*n);return 1===n?{image:t,width:s,height:r}:(e.canvas.height=r,e.canvas.width=s,e.clearRect(0,0,s,r),e.drawImage(t,0,0,t.width,t.height,0,0,s,r),{image:e.canvas,width:s,height:r})}(t,i,r,a),f=n+(r-c)/2,u=s+(a-p)/2;this._texture.copyExternalImage({image:l,x:f,y:u,width:c,height:p}),o.x=f,o.y=u,o.width=c,o.height=p,I(this._texture),this.onUpdate(c!==r||p!==a)}).catch(t=>{this._texture&&this._mapping[e]===o&&this.onError({url:i.url,source:i.source,sourceIndex:i.sourceIndex,loadOptions:this._loadOptions,error:t})}).finally(()=>{this._pendingCount--})}}}let O=[0,0,0,255],A={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},sizes:{attribute:"instanceSizes",accessor:"getSize",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:O,size:4},angles:{attribute:"instanceAngles",accessor:"getAngle",arrowAccessor:!0,semantic:"scalar",size:1},pixelOffsets:{attribute:"instancePixelOffset",accessor:"getPixelOffset",arrowAccessor:!0,semantic:"vector",size:2},iconOffset:{attribute:"instanceOffsets",accessor:"iconOffset",semantic:"vector",size:2,prop:!1},iconFrame:{attribute:"instanceIconFrames",accessor:"iconFrame",semantic:"vector",size:4,prop:!1},iconMask:{attribute:"instanceColorModes",accessor:"iconMask",semantic:"vector",size:1,prop:!1}},M={positions:{type:"object",value:null,optional:!0},sizes:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},angles:{type:"object",value:null,optional:!0},pixelOffsets:{type:"object",value:null,optional:!0},iconAtlas:{type:"image",value:null,async:!0},iconMapping:{type:"object",value:{},async:!0},sizeScale:{type:"number",value:1,min:0},billboard:!0,sizeUnits:"pixels",sizeBasis:"height",sizeMinPixels:{type:"number",min:0,value:0},sizeMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},alphaCutoff:{type:"number",value:.05,min:0,max:1},getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:e=>e.position},getIcon:{type:"accessor",arrow:"row",value:e=>e.icon},getColor:{type:"accessor",arrow:!0,value:O},getSize:{type:"accessor",arrow:!0,value:1},getAngle:{type:"accessor",arrow:!0,value:0},getPixelOffset:{type:"accessor",arrow:!0,value:[0,0]},onIconError:{type:"function",value:null,optional:!0},textureParameters:{type:"object",ignore:!0,value:null}};class E extends n.A{_getLoadersForProp(e){return"iconMapping"===e?[o.JSONLoader]:super._getLoadersForProp(e)}getShaders(){let e=!!this.props.data?.attributes?.rowIndexes;return super.getShaders({vs:m,fs:v,source:function(e,t=!1){return(t?y.replace("@location(0) positions: vec2<f32>,","@builtin(vertex_index) vertexIndex: u32,").replace("  // write geometry fields",`  let quad = array(vec2<f32>(-1, 1), vec2<f32>(1, 1), vec2<f32>(-1, -1), vec2<f32>(1, -1));
  let quadPosition = quad[inp.vertexIndex];
  // write geometry fields`).replaceAll("inp.positions","quadPosition"):y).replace("PICKING_COLOR_ATTRIBUTE",e?"@location(10) rowIndexes: u32,":"").replace("PICKING_COLOR_VALUE",e?"picking_getPickingColorFromIndex(inp.rowIndexes)":"picking_getPickingColorFromIndex(inp.instanceIndex + icon.rowIndexOffset)")}(e,!!this.state?.columns),defines:e?{USE_ROW_INDEXES:!0}:{},modules:[s.A,r.A,a.Ay,x]})}initializeState(){this.state={iconManager:new z(this.context.device,{onUpdate:this._onUpdate.bind(this),onError:this._onError.bind(this)})},this._initializeAttributes()}_initializeAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceSizes:{size:1,transition:!0,bufferGroup:"icon-instance-data",accessor:"getSize",defaultValue:1},instanceIconDefs:{size:7,bufferGroup:"icon-instance-data",accessor:"getIcon",transform:this.getInstanceIconDef,shaderAttributes:{instanceOffsets:{size:2,elementOffset:0},instanceIconFrames:{size:4,elementOffset:2},instanceColorModes:{size:1,elementOffset:6}}},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,bufferGroup:"icon-instance-data",accessor:"getColor",semanticType:"color",defaultValue:O},instanceAngles:{size:1,transition:!0,bufferGroup:"icon-instance-data",accessor:"getAngle"},instancePixelOffset:{size:2,transition:!0,bufferGroup:"icon-instance-data",accessor:"getPixelOffset"},...this.props.data?.attributes?.rowIndexes?{rowIndexes:{size:1,type:"uint32",noAlloc:!0}}:{}})}updateState(e){super.updateState(e);let{props:t,oldProps:i,changeFlags:o}=e,n=this.getAttributeManager(),{iconAtlas:s,iconMapping:r,data:a,getIcon:l,textureParameters:c}=t,{iconManager:p}=this.state;if("string"==typeof s)return;let f=s||this.internalState.isAsyncPropLoading("iconAtlas");p.setProps({loadOptions:t.loadOptions,autoPacking:!f,iconAtlas:s,iconMapping:f?r:null,textureParameters:c}),f?i.iconMapping!==t.iconMapping&&n?.invalidate("getIcon"):(o.dataChanged||t.iconAtlas!==i.iconAtlas||o.updateTriggersChanged&&(o.updateTriggersChanged.all||o.updateTriggersChanged.getIcon))&&p.packIcons(a,l),!this._updateColumnState(e)&&o.extensionsChanged&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll())}_updateColumnState(e){return Object.keys(this.resolveColumns(A)).length>0?(this._updateColumns(e),!0):!!this.state.columns&&(this._destroyColumns(),this.internalState.attributeManager=super._getAttributeManager(),this._initializeAttributes(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll(),!0)}_updateColumns(e){let{props:t,oldProps:i,changeFlags:o}=e;if(t.extensions.length||Object.keys(t.transitions||{}).length)throw Error("Icon Arrow columns do not support extensions or transitions");let n=!!t.data?.attributes?.rowIndexes;if(!this.state.columns||!!i.data?.attributes?.rowIndexes!==n){this._destroyColumns(),this.state.model?.destroy(),this.state.model=void 0,this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null;let e=new l.h(this.context.device,A,"Icon",!0);this.state.columns=e;let i="webgl"===this.context.device.type?(0,u.M)(this.context.device,this._getGeometry()):void 0;this.state.arrowGeometry=i,this.state.arrowModel=new g.X(this.context.device,{...this.getShaders(),id:t.id,...i?{geometry:i}:{topology:"triangle-strip",vertexCount:4},bufferLayout:e.getBufferLayouts(n),isInstanced:!0,inferDrawCount:"instance"})}let s=(e,i)=>this.getInstanceIconDef(t.getIcon(e,i)),r={iconOffset:(e,t)=>s(e,t).slice(0,2),iconFrame:(e,t)=>s(e,t).slice(2,6),iconMask:(e,t)=>s(e,t)[6]};this.state.columns.updateIfNeeded({props:Object.assign(Object.create(t),r),oldProps:Object.assign(Object.create(i),r),changeFlags:{...o,dataChanged:o.dataChanged||(!!this.state.iconDefinitionsDirty||t.iconMapping!==i.iconMapping)&&"icon definitions changed"}},{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!0}}),this.state.iconDefinitionsDirty=!1}_destroyColumns(){this.state.columns?.destroy(),this.state.arrowModel?.destroy(),this.state.arrowGeometry?.destroy(),this.state.columns=void 0,this.state.arrowModel=void 0,this.state.arrowGeometry=void 0}getModels(){return this.state?.arrowModel?[this.state.arrowModel]:super.getModels()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return super.isLoaded&&this.state.iconManager.isLoaded&&!this.state.columns?.loading}finalizeState(e){this._destroyColumns(),super.finalizeState(e),this.state.iconManager.finalize()}draw(e){this._drawModel(this.state.arrowModel??this.state.model,e)}_drawModel(e,t){let{sizeScale:i,sizeBasis:o,sizeMinPixels:n,sizeMaxPixels:s,sizeUnits:r,billboard:a,alphaCutoff:l}=this.props,{iconManager:p}=this.state,f=p.getTexture();if(f){let p={rowIndexOffset:0,iconsTexture:f,iconsTextureDim:[f.width,f.height],sizeUnits:c.p5[r],sizeScale:i,sizeBasis:+("height"===o),sizeMinPixels:n,sizeMaxPixels:s,billboard:a,alphaCutoff:l};e.shaderInputs.setProps({icon:p});let u=t&&this.getModelDrawOptions(e,t);this.state.columns?this.state.columns.draw(e,this.context.renderPass,t=>e.shaderInputs.setProps({icon:{rowIndexOffset:t}}),u,this.getNumInstances()):e.draw(this.context.renderPass,u)}}_getGeometry(){return new d.V2({topology:"triangle-strip",attributes:{positions:{size:2,value:new Float32Array([-1,1,1,1,-1,-1,1,-1])}}})}_getModel(e=this.props.id){return new p.A(this.context.device,{...this.getShaders(),id:e,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:this._getGeometry(),isInstanced:!0})}_onUpdate(e){e?(this.state.iconDefinitionsDirty=!0,this.getAttributeManager()?.invalidate("getIcon"),this.setNeedsUpdate()):this.setNeedsRedraw()}_onError(e){let t=this.getCurrentLayer()?.props.onIconError;t?t(e):f.A.error(e.error.message)()}getInstanceIconDef(e){let{x:t,y:i,width:o,height:n,mask:s,anchorX:r=o/2,anchorY:a=n/2}=this.state.iconManager.getIconMapping(e);return[o/2-r,n/2-a,t,i,o,n,+!!s]}}E.defaultProps=M,E.layerName="IconLayer";let R=E},682759(e,t,i){i.d(t,{A:()=>S});var o=i(591222),n=i(284175),s=i(846487),r=i(119754),a=i(609350),l=i(188599),c=i(843874),p=i(159448),f=i(588867);let u=`\
layout(std140) uniform scatterplotUniforms {
  float radiusScale;
  float radiusMinPixels;
  float radiusMaxPixels;
  float lineWidthScale;
  float lineWidthMinPixels;
  float lineWidthMaxPixels;
  float stroked;
  float filled;
  bool antialiasing;
  bool billboard;
  highp int radiusUnits;
  highp int lineWidthUnits;
  highp uint rowIndexOffset;
} scatterplot;
`,g={name:"scatterplot",vs:u,fs:u,source:"",uniformTypes:{radiusScale:"f32",radiusMinPixels:"f32",radiusMaxPixels:"f32",lineWidthScale:"f32",lineWidthMinPixels:"f32",lineWidthMaxPixels:"f32",stroked:"f32",filled:"f32",antialiasing:"i32",billboard:"i32",radiusUnits:"i32",lineWidthUnits:"i32",rowIndexOffset:"u32"}},d=`\
#version 300 es
#define SHADER_NAME scatterplot-layer-vertex-shader
in vec3 positions;
in vec3 instancePositions;
in vec3 instancePositions64Low;
in float instanceRadius;
in float instanceLineWidths;
in vec4 instanceFillColors;
in vec4 instanceLineColors;
#ifdef USE_ROW_INDEXES
in float rowIndexes;
#endif
in vec2 instancePixelOffset;
out vec4 vFillColor;
out vec4 vLineColor;
out vec2 unitPosition;
out float innerUnitRadius;
out float outerRadiusPixels;
void main(void) {
geometry.worldPosition = instancePositions;
outerRadiusPixels = clamp(
project_size_to_pixel(scatterplot.radiusScale * instanceRadius, scatterplot.radiusUnits),
scatterplot.radiusMinPixels, scatterplot.radiusMaxPixels
);
float lineWidthPixels = clamp(
project_size_to_pixel(scatterplot.lineWidthScale * instanceLineWidths, scatterplot.lineWidthUnits),
scatterplot.lineWidthMinPixels, scatterplot.lineWidthMaxPixels
);
outerRadiusPixels += scatterplot.stroked * lineWidthPixels / 2.0;
float edgePadding = scatterplot.antialiasing ? (outerRadiusPixels + SMOOTH_EDGE_RADIUS) / outerRadiusPixels : 1.0;
unitPosition = edgePadding * positions.xy;
geometry.uv = unitPosition;
#ifdef USE_ROW_INDEXES
geometry.pickingColor = picking_getPickingColorFromIndex(rowIndexes);
#else
geometry.pickingColor = picking_getPickingColorFromIndex(uint(gl_InstanceID) + scatterplot.rowIndexOffset);
#endif
innerUnitRadius = 1.0 - scatterplot.stroked * lineWidthPixels / outerRadiusPixels;
if (scatterplot.billboard) {
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, vec3(0.0), geometry.position);
gl_Position = project_globe_billboard_clipspace(gl_Position, geometry.position.xyz);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
vec3 offset = edgePadding * positions * outerRadiusPixels;
offset.xy += instancePixelOffset;
DECKGL_FILTER_SIZE(offset, geometry);
gl_Position.xy += project_pixel_size_to_clipspace(offset.xy);
if (project_globe_is_occluded(geometry.position.xyz)) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
} else {
vec3 offset = edgePadding * positions * project_pixel_size(outerRadiusPixels);
offset.xy += project_pixel_size(instancePixelOffset);
DECKGL_FILTER_SIZE(offset, geometry);
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, offset, geometry.position);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
}
vFillColor = vec4(instanceFillColors.rgb, instanceFillColors.a * layer.opacity);
DECKGL_FILTER_COLOR(vFillColor, geometry);
vLineColor = vec4(instanceLineColors.rgb, instanceLineColors.a * layer.opacity);
DECKGL_FILTER_COLOR(vLineColor, geometry);
}
`,h=`\
#version 300 es
#define SHADER_NAME scatterplot-layer-fragment-shader
precision highp float;
in vec4 vFillColor;
in vec4 vLineColor;
in vec2 unitPosition;
in float innerUnitRadius;
in float outerRadiusPixels;
out vec4 fragColor;
void main(void) {
geometry.uv = unitPosition;
float distToCenter = length(unitPosition) * outerRadiusPixels;
float inCircle = scatterplot.antialiasing ?
smoothedge(distToCenter, outerRadiusPixels) :
step(distToCenter, outerRadiusPixels);
if (inCircle == 0.0) {
discard;
}
if (scatterplot.stroked > 0.5) {
float isLine = scatterplot.antialiasing ?
smoothedge(innerUnitRadius * outerRadiusPixels, distToCenter) :
step(innerUnitRadius * outerRadiusPixels, distToCenter);
if (scatterplot.filled > 0.5) {
fragColor = mix(vFillColor, vLineColor, isLine);
} else {
if (isLine == 0.0) {
discard;
}
fragColor = vec4(vLineColor.rgb, vLineColor.a * isLine);
}
} else if (scatterplot.filled < 0.5) {
discard;
} else {
fragColor = vFillColor;
}
fragColor.a *= inCircle;
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,x=`\
// Main shaders

struct ScatterplotUniforms {
  radiusScale: f32,
  radiusMinPixels: f32,
  radiusMaxPixels: f32,
  lineWidthScale: f32,
  lineWidthMinPixels: f32,
  lineWidthMaxPixels: f32,
  stroked: f32,
  filled: f32,
  antialiasing: i32,
  billboard: i32,
  radiusUnits: i32,
  lineWidthUnits: i32,
  rowIndexOffset: u32,
};

@group(0) @binding(0) var<uniform> scatterplot: ScatterplotUniforms;

struct Attributes {
  @builtin(instance_index) instanceIndex : u32,
  @builtin(vertex_index) vertexIndex : u32,
  @location(0) positions: vec3<f32>,
  @location(1) instancePositions: vec3<f32>,
  @location(2) instancePositions64Low: vec3<f32>,
  @location(3) instanceRadius: f32,
  @location(4) instanceLineWidths: f32,
  @location(5) instanceFillColors: vec4<f32>,
  @location(6) instanceLineColors: vec4<f32>,
  @location(7) instancePixelOffset: vec2<f32>,
  PICKING_COLOR_ATTRIBUTE
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) vFillColor: vec4<f32>,
  @location(1) vLineColor: vec4<f32>,
  @location(2) unitPosition: vec2<f32>,
  @location(3) innerUnitRadius: f32,
  @location(4) outerRadiusPixels: f32,
  @location(5) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var varyings: Varyings;

  // Draw an inline geometry constant array clip space triangle to verify that rendering works.
  // var positions = array<vec2<f32>, 3>(vec2(0.0, 0.5), vec2(-0.5, -0.5), vec2(0.5, -0.5));
  // if (attributes.instanceIndex == 0) {
  //   varyings.position = vec4<f32>(positions[attributes.vertexIndex], 0.0, 1.0);
  //   return varyings;
  // }

  geometry.worldPosition = attributes.instancePositions;

  // Multiply out radius and clamp to limits
  varyings.outerRadiusPixels = clamp(
    project_unit_size_to_pixel(scatterplot.radiusScale * attributes.instanceRadius, scatterplot.radiusUnits),
    scatterplot.radiusMinPixels, scatterplot.radiusMaxPixels
  );

  // Multiply out line width and clamp to limits
  let lineWidthPixels = clamp(
    project_unit_size_to_pixel(scatterplot.lineWidthScale * attributes.instanceLineWidths, scatterplot.lineWidthUnits),
    scatterplot.lineWidthMinPixels, scatterplot.lineWidthMaxPixels
  );

  // outer radius needs to offset by half stroke width
  varyings.outerRadiusPixels += scatterplot.stroked * lineWidthPixels / 2.0;
  // Expand geometry to accommodate edge smoothing
  // WGSL selects the second value when the condition is true, so keep the antialiased path second.
  let edgePadding = select(
    1.0,
    (varyings.outerRadiusPixels + SMOOTH_EDGE_RADIUS) / varyings.outerRadiusPixels,
    scatterplot.antialiasing != 0
  );

  // position on the containing square in [-1, 1] space
  varyings.unitPosition = edgePadding * attributes.positions.xy;
  geometry.uv = varyings.unitPosition;
  geometry.pickingColor = PICKING_COLOR_VALUE;

  varyings.innerUnitRadius = 1.0 - scatterplot.stroked * lineWidthPixels / varyings.outerRadiusPixels;

  if (scatterplot.billboard != 0) {
    let projectedPosition = project_position_to_clipspace_and_commonspace(
      attributes.instancePositions,
      attributes.instancePositions64Low,
      vec3<f32>(0.0)
    );
    geometry.position = projectedPosition.commonPosition;
    varyings.position = project_globe_billboard_clipspace(projectedPosition.clipPosition, geometry.position.xyz);
    // DECKGL_FILTER_GL_POSITION(varyings.position, geometry);
    var offset = edgePadding * attributes.positions * varyings.outerRadiusPixels;
    offset = vec3<f32>(offset.xy + attributes.instancePixelOffset, offset.z);
    DECKGL_FILTER_SIZE(&offset, geometry);
    let clipPixels = project_pixel_size_to_clipspace(offset.xy);
    varyings.position = vec4<f32>(varyings.position.x + clipPixels.x, varyings.position.y + clipPixels.y, varyings.position.z, varyings.position.w);
    geometry.position = vec4<f32>(
      geometry.position.xy + project_pixel_size_vec2(offset.xy),
      geometry.position.zw
    );
    // Hide points whose anchor is behind the globe; culling handles non-billboard points
    if (project_globe_is_occluded(projectedPosition.commonPosition.xyz)) {
      varyings.position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    }
  } else {
    var offset = edgePadding * attributes.positions * project_pixel_size_float(varyings.outerRadiusPixels);
    offset = vec3<f32>(offset.xy + project_pixel_size_vec2(attributes.instancePixelOffset), offset.z);
    DECKGL_FILTER_SIZE(&offset, geometry);
    let projectedPosition = project_position_to_clipspace_and_commonspace(
      attributes.instancePositions,
      attributes.instancePositions64Low,
      offset
    );
    geometry.position = projectedPosition.commonPosition;
    varyings.position = projectedPosition.clipPosition;
    // DECKGL_FILTER_GL_POSITION(varyings.position, geometry);
  }


  // Apply opacity to instance color, or return instance picking color
  varyings.vFillColor = vec4<f32>(attributes.instanceFillColors.rgb, attributes.instanceFillColors.a * layer.opacity);
  // DECKGL_FILTER_COLOR(varyings.vFillColor, geometry);
  varyings.vLineColor = vec4<f32>(attributes.instanceLineColors.rgb, attributes.instanceLineColors.a * layer.opacity);
  // DECKGL_FILTER_COLOR(varyings.vLineColor, geometry);
  varyings.pickingColor = geometry.pickingColor;

  DECKGL_FILTER_GL_POSITION(&varyings.position, geometry);

  return varyings;
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
  fragmentGeometry.uv = varyings.unitPosition;

  let distToCenter = length(varyings.unitPosition) * varyings.outerRadiusPixels;
  let inCircle = select(
    step(distToCenter, varyings.outerRadiusPixels),
    smoothedge(distToCenter, varyings.outerRadiusPixels),
    scatterplot.antialiasing != 0
  );

  if (inCircle == 0.0) {
    discard;
  }

  var fragColor: vec4<f32>;

  if (scatterplot.stroked != 0) {
    let isLine = select(
      step(varyings.innerUnitRadius * varyings.outerRadiusPixels, distToCenter),
      smoothedge(varyings.innerUnitRadius * varyings.outerRadiusPixels, distToCenter),
      scatterplot.antialiasing != 0
    );

    if (scatterplot.filled > 0.5) {
      fragColor = mix(varyings.vFillColor, varyings.vLineColor, isLine);
    } else {
      if (isLine == 0.0) {
        discard;
      }
      fragColor = vec4<f32>(varyings.vLineColor.rgb, varyings.vLineColor.a * isLine);
    }
  } else if (scatterplot.filled < 0.5) {
    discard;
  } else {
    fragColor = varyings.vFillColor;
  }

  fragColor.a *= inCircle;


  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(varyings.pickingColor)) {
      discard;
    }
    var extensionColor = fragColor;
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(varyings.pickingColor, varyings.position);
  }

  DECKGL_FILTER_COLOR(&fragColor, fragmentGeometry);

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(varyings.pickingColor - highlightedObjectColor))) {
      let highLightAlpha = picking.highlightColor.a;
      let blendedAlpha = highLightAlpha + fragColor.a * (1.0 - highLightAlpha);
      if (blendedAlpha > 0.0) {
        let highLightRatio = highLightAlpha / blendedAlpha;
        fragColor = vec4<f32>(
          mix(fragColor.rgb, picking.highlightColor.rgb, highLightRatio),
          blendedAlpha
        );
      } else {
        fragColor = vec4<f32>(fragColor.rgb, 0.0);
      }
    }
  }

  // Apply premultiplied alpha as required by transparent canvas
  fragColor = deckgl_premultiplied_alpha(fragColor);
  return fragColor;
  // return vec4<f32>(0, 0, 1, 1);
}
`;var m=i(67645),v=i(60608);let y=[0,0,0,255],_={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},radii:{attribute:"instanceRadius",accessor:"getRadius",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},fillColors:{attribute:"instanceFillColors",accessor:"getFillColor",arrowAccessor:!0,semantic:"color",defaultColor:y,size:4},lineColors:{attribute:"instanceLineColors",accessor:"getLineColor",arrowAccessor:!0,semantic:"color",defaultColor:y,size:4},lineWidths:{attribute:"instanceLineWidths",accessor:"getLineWidth",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},pixelOffsets:{attribute:"instancePixelOffset",accessor:"getPixelOffset",semantic:"vector",size:2,prop:!1}};function C(e){return Object.keys((0,m.S)(e,_)).length>0}class P extends v.h{constructor(e){super(e,_,"Scatterplot",!0)}}let b={size:1,type:"uint32",noAlloc:!0},w=e=>e.position,L={radiusUnits:"meters",radiusScale:{type:"number",min:0,value:1},radiusMinPixels:{type:"number",min:0,value:0},radiusMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},lineWidthUnits:"meters",lineWidthScale:{type:"number",min:0,value:1},lineWidthMinPixels:{type:"number",min:0,value:0},lineWidthMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},stroked:!1,filled:!0,billboard:!1,antialiasing:!0,getPosition:{type:"accessor",arrow:!0,arrowWithExtensions:"row",constantTypes:["array"],value:w},getRadius:{type:"accessor",arrow:!0,arrowWithExtensions:"row",value:1},getFillColor:{type:"accessor",arrow:!0,arrowWithExtensions:"row-color",value:y},getLineColor:{type:"accessor",arrow:!0,arrowWithExtensions:"row-color",value:y},getLineWidth:{type:"accessor",arrow:!0,arrowWithExtensions:"row",value:1},getPixelOffset:{type:"accessor",value:[0,0]},positions:{type:"object",value:null,optional:!0},radii:{type:"object",value:null,optional:!0},fillColors:{type:"object",value:null,optional:!0},lineColors:{type:"object",value:null,optional:!0},lineWidths:{type:"object",value:null,optional:!0}};class I extends o.A{getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}_getAttributeManager(){return C(this.props)?null:super._getAttributeManager()}getPickingInfo(e){let{info:t}=e;return!this.state.columns||t.index<0?super.getPickingInfo(e):(t.object=this.state.columns.getPickingObject(t.index),t)}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e),this.state.geometry?.destroy()}getShaders(){let e=!!this.props.data?.attributes?.rowIndexes;return super.getShaders({vs:d,fs:h,source:function(e,t=!1){return(t?x.replace("@location(0) positions: vec3<f32>,","").replace("  var varyings: Varyings;",`  var varyings: Varyings;
  let quadPositions = array<vec3<f32>, 4>(vec3<f32>(-1.0, -1.0, 0.0), vec3<f32>(1.0, -1.0, 0.0), vec3<f32>(-1.0, 1.0, 0.0), vec3<f32>(1.0, 1.0, 0.0));
  let quadPosition = quadPositions[attributes.vertexIndex];`).replaceAll("attributes.positions","quadPosition"):x).replace("PICKING_COLOR_ATTRIBUTE",e?"@location(8) rowIndexes: u32,":"").replace("PICKING_COLOR_VALUE",e?"picking_getPickingColorFromIndex(attributes.rowIndexes)":"picking_getPickingColorFromIndex(attributes.instanceIndex + scatterplot.rowIndexOffset)")}(e,"webgpu"===this.context.device.type&&C(this.props)),defines:e?{USE_ROW_INDEXES:!0}:{},modules:[n.A,s.A,r.Ay,g]})}initializeState(){if(C(this.props)){if(this.props.extensions.length)throw Error("Scatterplot Arrow columns do not support extensions");return}this.initializeAccessorAttributes()}initializeAccessorAttributes(){let e=this.props.data?.attributes?.rowIndexes?{rowIndexes:b}:{};this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),transition:!0,accessor:"getPosition",...this.usePositionTransforms()},instanceRadius:{size:1,transition:!0,accessor:"getRadius",defaultValue:1,bufferGroup:"scatterplot-instance-data"},instanceFillColors:{size:this.props.colorFormat.length,transition:!0,type:"unorm8",accessor:"getFillColor",semanticType:"color",defaultValue:y,bufferGroup:"scatterplot-instance-data"},instanceLineColors:{size:this.props.colorFormat.length,transition:!0,type:"unorm8",accessor:"getLineColor",semanticType:"color",defaultValue:y,bufferGroup:"scatterplot-instance-data"},instanceLineWidths:{size:1,transition:!0,accessor:"getLineWidth",defaultValue:1,bufferGroup:"scatterplot-instance-data"},instancePixelOffset:{size:2,transition:!0,accessor:"getPixelOffset",bufferGroup:"scatterplot-instance-data"},...e})}updateState(e){if(C(this.props))return void this.updateColumnState(e);this.restoreAccessorState(),super.updateState(e);let t=this.getAttributeManager(),i=!!this.props.data?.attributes?.rowIndexes,o=!!t.attributes.rowIndexes!==i;o&&(i?t.addInstanced({rowIndexes:b}):t.remove(["rowIndexes"])),(e.changeFlags.extensionsChanged||o)&&(this.state.model?.destroy(),this.state.model=this._getModel(),t.invalidateAll())}restoreAccessorState(){if(this.state.columns){for(let e of(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.props.extensions))e.initializeState.call(this,this.context,e);this.state.model?.destroy(),this.state.model=this._getModel()}}updateColumnState(e){if(this.props.extensions.length)throw Error("Scatterplot Arrow columns do not support extensions");let t=!this.state.columns;if(t){if(e.changeFlags.extensionsChanged)for(let t of e.oldProps.extensions??[])t.finalizeState.call(this,this.context,t);this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new P(this.context.device)}(t||e.changeFlags.extensionsChanged||!!e.props.data?.attributes?.rowIndexes!=!!e.oldProps.data?.attributes?.rowIndexes)&&(this.state.model?.destroy(),this.state.model=this._getModel()),this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===w}})}draw(e){let{radiusUnits:t,radiusScale:i,radiusMinPixels:o,radiusMaxPixels:n,stroked:s,filled:r,billboard:l,antialiasing:c,lineWidthUnits:p,lineWidthScale:f,lineWidthMinPixels:u,lineWidthMaxPixels:g}=this.props,d={stroked:s,filled:r,billboard:l,antialiasing:c,radiusUnits:a.p5[t],radiusScale:i,radiusMinPixels:o,radiusMaxPixels:n,lineWidthUnits:a.p5[p],lineWidthScale:f,lineWidthMinPixels:u,lineWidthMaxPixels:g,rowIndexOffset:0},h=this.state.model;!h||this.state.columns&&!!this.props.data?.attributes?.rowIndexes!==this.state.columns.hasRowIndexes||(h.shaderInputs.setProps({scatterplot:d}),this.state.columns?this.state.columns.draw(h,this.context.renderPass,e=>h.shaderInputs.setProps({scatterplot:{rowIndexOffset:e}}),this.getModelDrawOptions(h,e),this.getNumInstances()):h.draw(this.context.renderPass,this.getModelDrawOptions(h,e)))}_getModel(){this.state.geometry?.destroy(),this.state.geometry=void 0;let e=new c.V2({topology:"triangle-strip",attributes:{positions:{size:3,value:new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0])}}}),t={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts(!!this.props.data?.attributes?.rowIndexes)??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};if(this.state.columns){if("webgpu"===this.context.device.type)return new p.X(this.context.device,{...t,topology:"triangle-strip",vertexCount:4,inferDrawCount:"instance"});let i=(0,f.M)(this.context.device,e);return this.state.geometry=i,new p.X(this.context.device,{...t,geometry:i,inferDrawCount:"instance"})}return new l.A(this.context.device,{...t,geometry:e,enforceMatchingVectorLengths:!1,inferDrawCount:"no"})}}I.defaultProps=L,I.layerName="ScatterplotLayer";let S=I},941661(e,t,i){i.d(t,{$q:()=>h,A4:()=>c,Dt:()=>l,S8:()=>u});var o=i(355230),n=i(119608);let s="clockwise",r="counter-clockwise",a={isClosed:!0};function l(e){return"positions"in e?e.positions:e}function c(e){return"holeIndices"in e?e.holeIndices:null}function p(e,t,i,o,s){let r,l,c=t,p=i.length;for(let t=0;t<p;t++)for(let n=0;n<o;n++)e[c++]=i[t][n]||0;if(r=i[0],l=i[i.length-1],r[0]!==l[0]||r[1]!==l[1]||r[2]!==l[2])for(let t=0;t<o;t++)e[c++]=i[0][t]||0;return a.start=t,a.end=c,a.size=o,(0,n.UD)(e,s,a),c}function f(e,t,i,o,s=0,r,l){let c=(r=r||i.length)-s;if(c<=0)return t;let p=t;for(let t=0;t<c;t++)e[p++]=i[s+t];if(!function(e,t,i,o){for(let n=0;n<t;n++)if(e[i+n]!==e[o-t+n])return!1;return!0}(i,o,s,r))for(let t=0;t<o;t++)e[p++]=i[s+t];return a.start=t,a.end=p,a.size=o,(0,n.UD)(e,l,a),p}function u(e,t){var i,o=e;if(!Array.isArray(o=o&&o.positions||o)&&!ArrayBuffer.isView(o))throw Error("invalid polygon");let n=[],a=[];if("positions"in e){let{positions:i,holeIndices:o}=e;if(o){let e=0;for(let l=0;l<=o.length;l++)e=f(n,e,i,t,o[l-1],o[l],0===l?s:r),a.push(e);return a.pop(),{positions:n,holeIndices:a}}e=i}if(!Array.isArray(e[0]))return f(n,0,e,t,0,n.length,s),n;if(!((i=e).length>=1&&i[0].length>=2&&Number.isFinite(i[0][0]))){let i=0;for(let[o,l]of e.entries())i=p(n,i,l,t,0===o?s:r),a.push(i);return a.pop(),{positions:n,holeIndices:a}}return p(n,0,e,t,s),n}function g(e,t,i){let o=e.length/3,n=0;for(let s=0;s<o;s++){let r=(s+1)%o;n+=e[3*s+t]*e[3*r+i],n-=e[3*r+t]*e[3*s+i]}return Math.abs(n/2)}function d(e,t,i,o){let n=e.length/3;for(let s=0;s<n;s++){let n=3*s,r=e[n+0],a=e[n+1],l=e[n+2];e[n+t]=r,e[n+i]=a,e[n+o]=l}}function h(e,t,i,n,s){let r=c(e);r&&(r=r.map(e=>e/t));let a=l(e),p=n&&(3===t||s),f=t;if(p&&2===t){let e=[];for(let t=0;t<a.length;t+=2)e.push(a[t],a[t+1],0);a=e,f=3}if(i){let e=a.length;a=a.slice();let t=[];for(let o=0;o<e;o+=f){t[0]=a[o],t[1]=a[o+1],p&&(t[2]=a[o+2]??0);let e=i(t);a[o]=e[0],a[o+1]=e[1],p&&(a[o+2]=e[2])}}let u=s?a.slice():null;if(p){let e=g(a,0,1),t=g(a,0,2),o=g(a,1,2);if(!e&&!t&&!o)return[];e>t&&e>o||(t>o?(i||(a=a.slice()),d(a,0,2,1)):(i||(a=a.slice()),d(a,2,0,1)))}let h=o(a,r,f);if(u)for(let e=0;e<h.length;e+=3){let t=h[e]*f,i=h[e+1]*f,o=h[e+2]*f;u[t]*(u[i+1]*u[o+2]-u[i+2]*u[o+1])+u[t+1]*(u[i+2]*u[o]-u[i]*u[o+2])+u[t+2]*(u[i]*u[o+1]-u[i+1]*u[o])<0&&([h[e+1],h[e+2]]=[h[e+2],h[e+1]])}return h}},563744(e,t,i){i.d(t,{A:()=>M});var o=i(591222),n=i(284175),s=i(846487),r=i(487238),a=i(119754),l=i(907914),c=i(188599),p=i(843874),f=i(941661),u=i(544941),g=i(119608),d=i(790080),h=i(375114),x=i(566158);class m extends u.A{constructor(e){let{fp64:t,IndexType:i=Uint32Array}=e;super({...e,attributes:{positions:{size:3,type:t?Float64Array:Float32Array},vertexValid:{type:Uint16Array,size:1},indices:{type:i,size:1}}})}get(e){let{attributes:t}=this;return"indices"===e?t.indices&&t.indices.subarray(0,this.vertexCount):t[e]}updateGeometry(e){super.updateGeometry(e);let t=this.buffers.indices;if(t)this.vertexCount=(t.value||t).length;else if(this.data&&!this.geometryAccessor)throw Error("missing indices buffer")}prepareGeometry(e){return this.preparePolygon(e,this.inputPositionSize)}normalizeGeometry(e){if(!this.opts.transform)return this.preparePolygon(e,this.positionSize);if(!this.normalize)return e;if(v(e)){for(let t of e){let{positions:e,holeIndices:i,edgeTypes:o}=t,n=[...i||[],e.length],s=0;for(let t=0;t<n.length;t++){let i=n[t];if((0,g.UD)(e,0===t?"clockwise":"counter-clockwise",{start:s,end:i,size:this.positionSize,isClosed:!0})&&o){let e=s/this.positionSize,t=i/this.positionSize-1,n=o.slice(e,t).reverse();for(let t=0;t<n.length;t++)o[e+t]=n[t]}s=i}}return e}return f.S8(e,this.positionSize)}preparePolygon(e,t){if(this.normalize){let i=f.S8(e,t);if(this.opts.resolution){let e=(0,d.w)(f.Dt(i),f.A4(i),{size:t,gridResolution:this.opts.resolution,edgeTypes:!0});return this.refinePolygons(e,t)}if(this.opts.wrapLongitude){let e=(0,h.E)(f.Dt(i),f.A4(i),{size:t,maxLatitude:86,edgeTypes:!0});return this.refinePolygons(e,t)}return this.opts.projectionTolerance?this.refinePolygons([i],t):i}return e}refinePolygons(e,t){let{projectionTolerance:i,projectionToleranceScale:o,transform:n}=this.opts;if(!i)return e;if(!n)throw Error("Projection refinement requires preprojected polygons");let s=o||[1,1,1];return e.map(e=>{let o=f.Dt(e),r=f.A4(e),a=e.edgeTypes,l=[],c=[],p=[],u=0;for(let e of[...r||[],o.length]){u&&c.push(l.length);let r=Array.from(o.slice(u,e));r.length&&r.slice(0,t).some((e,i)=>e!==r[r.length-t+i])&&r.push(...r.slice(0,t));let f=(0,x.A)(r,{size:t,targetSize:3,transform:e=>n(Array.from(e)).map((e,t)=>e*s[t]),tolerance:i});for(let e of f.sourcePositions)l.push(e);for(let e=0;e<f.segmentIndices.length;e++){let i=u/t+(f.segmentIndices[e]+ +(1===f.segmentFractions[e]));p.push(a?a[i]:1)}p[p.length-1]=0,u=e}return{positions:l,holeIndices:c,edgeTypes:p}})}getGeometrySize(e){if(v(e)){let t=0;for(let i of e)t+=this.getGeometrySize(i);return t}return f.Dt(e).length/this.positionSize}getGeometryFromBuffer(e){return this.normalize||this.opts.transform||!this.buffers.indices?super.getGeometryFromBuffer(e):null}updateGeometryAttributes(e,t){if(e&&v(e))for(let i of e){let e=this.getGeometrySize(i);t.geometrySize=e,this.updateGeometryAttributes(i,t),t.vertexStart+=e,t.indexStart=this.indexStarts[t.geometryIndex+1]}else this._updateIndices(e,t),this._updatePositions(e,t),this._updateVertexValid(e,t)}_updateIndices(e,{geometryIndex:t,vertexStart:i,indexStart:o}){let{attributes:n,indexStarts:s,typedArrayManager:r}=this,a=n.indices;if(!a||!e)return;let l=o,c=f.$q(e,this.positionSize,this.opts.preproject,this.opts.full3d,this.opts.geocentric);a=r.allocate(a,o+c.length,{copy:!0});for(let e=0;e<c.length;e++)a[l++]=c[e]+i;s[t+1]=o+c.length,n.indices=a}_updatePositions(e,{vertexStart:t,geometrySize:i}){let{attributes:{positions:o},positionSize:n}=this;if(!o||!e)return;let s=f.Dt(e);for(let e=t,r=0;r<i;e++,r++){let t=s[r*n],i=s[r*n+1],a=n>2?s[r*n+2]:0;o[3*e]=t,o[3*e+1]=i,o[3*e+2]=a}}_updateVertexValid(e,{vertexStart:t,geometrySize:i}){let{positionSize:o}=this,n=this.attributes.vertexValid,s=e&&f.A4(e);if(e&&e.edgeTypes?n.set(e.edgeTypes,t):n.fill(1,t,t+i),s)for(let e=0;e<s.length;e++)n[t+s[e]/o-1]=0;n[t+i-1]=0}}function v(e){return Array.isArray(e)&&e.length>0&&!Number.isFinite(e[0])}let y=`\
layout(std140) uniform solidPolygonUniforms {
  bool extruded;
  bool isWireframe;
  float elevationScale;
} solidPolygon;
`,_={name:"solidPolygon",source:`\
struct SolidPolygonUniforms {
  extruded: i32,
  isWireframe: i32,
  elevationScale: f32,
};

@group(0) @binding(auto) var<uniform> solidPolygon: SolidPolygonUniforms;
`,vs:y,fs:y,uniformTypes:{extruded:"i32",isWireframe:"i32",elevationScale:"f32"}},C=`\
in vec4 fillColors;
in vec4 lineColors;
in float rowIndexes;
out vec4 vColor;
struct PolygonProps {
vec3 positions;
vec3 positions64Low;
vec3 normal;
float elevations;
};
vec3 project_offset_normal(vec3 vector) {
if (project.coordinateFrame == COORDINATE_SYSTEM_GEODETIC) {
return normalize(vector * project.commonUnitsPerWorldUnit);
}
return project_normal(vector);
}
void calculatePosition(PolygonProps props) {
vec3 pos = props.positions;
vec3 pos64Low = props.positions64Low;
vec3 normal = props.normal;
vec4 colors = solidPolygon.isWireframe ? lineColors : fillColors;
geometry.worldPosition = props.positions;
geometry.pickingColor = picking_getPickingColorFromIndex(rowIndexes);
if (solidPolygon.extruded) {
pos.z += props.elevations * solidPolygon.elevationScale;
}
gl_Position = project_position_to_clipspace(pos, pos64Low, vec3(0.), geometry.position);
if (solidPolygon.extruded) {
#ifdef IS_SIDE_VERTEX
normal = project_offset_normal(normal);
#else
normal = project_normal(normal);
#endif
geometry.normal = normal;
}
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
if (solidPolygon.extruded) {
vec3 lightColor = lighting_getLightColor(colors.rgb, project.cameraPosition, geometry.position.xyz, geometry.normal);
vColor = vec4(lightColor, colors.a * layer.opacity);
} else {
vColor = vec4(colors.rgb, colors.a * layer.opacity);
}
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,P=`\
#version 300 es
#define SHADER_NAME solid-polygon-layer-vertex-shader
in vec3 vertexPositions;
in vec3 vertexPositions64Low;
in float elevations;
${C}
void main(void) {
PolygonProps props;
props.positions = vertexPositions;
props.positions64Low = vertexPositions64Low;
props.elevations = elevations;
props.normal = vec3(0.0, 0.0, 1.0);
calculatePosition(props);
}
`,b=`\
#version 300 es
#define SHADER_NAME solid-polygon-layer-vertex-shader-side
#define IS_SIDE_VERTEX
in vec2 positions;
in vec3 vertexPositions;
in vec3 nextVertexPositions;
in vec3 vertexPositions64Low;
in vec3 nextVertexPositions64Low;
in float elevations;
in float instanceVertexValid;
${C}
void main(void) {
if(instanceVertexValid < 0.5){
gl_Position = vec4(0.);
return;
}
PolygonProps props;
vec3 pos;
vec3 pos64Low;
vec3 nextPos;
vec3 nextPos64Low;
#if RING_WINDING_ORDER_CW == 1
pos = vertexPositions;
pos64Low = vertexPositions64Low;
nextPos = nextVertexPositions;
nextPos64Low = nextVertexPositions64Low;
#else
pos = nextVertexPositions;
pos64Low = nextVertexPositions64Low;
nextPos = vertexPositions;
nextPos64Low = vertexPositions64Low;
#endif
props.positions = mix(pos, nextPos, positions.x);
props.positions64Low = mix(pos64Low, nextPos64Low, positions.x);
props.normal = vec3(
pos.y - nextPos.y + (pos64Low.y - nextPos64Low.y),
nextPos.x - pos.x + (nextPos64Low.x - pos64Low.x),
0.0);
props.elevations = elevations * positions.y;
calculatePosition(props);
}
`,w=`\
#version 300 es
#define SHADER_NAME solid-polygon-layer-fragment-shader
precision highp float;
in vec4 vColor;
out vec4 fragColor;
void main(void) {
fragColor = vColor;
geometry.uv = vec2(0.);
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`;function L(){return`\
fn project_offset_normal(vector: vec3<f32>) -> vec3<f32> {
  if (project.coordinateFrame == COORDINATE_SYSTEM_GEODETIC) {
    return normalize(vector * project.commonUnitsPerWorldUnit);
  }
  return project_normal(vector);
}

fn apply_polygon_color(
  colors: vec4<f32>,
  normal: vec3<f32>,
  position: vec4<f32>
) -> vec4<f32> {
  if (solidPolygon.extruded != 0) {
    let lightColor = lighting_getLightColor2(
      colors.rgb,
      project.cameraPosition,
      position.xyz,
      normal
    );
    return vec4<f32>(lightColor, colors.a * layer.opacity);
  }
  return vec4<f32>(colors.rgb, colors.a * layer.opacity);
}
`}function I(){return`\
@fragment
fn fragmentMain(inp: Varyings) -> @location(0) vec4<f32> {
  geometry.uv = vec2<f32>(0.0, 0.0);
  fragmentGeometry.uv = geometry.uv;


  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(inp.pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(inp.pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(inp.pickingColor, inp.position);
  }

  var fragColor = inp.vColor;

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(inp.pickingColor - highlightedObjectColor))) {
      let highLightAlpha = picking.highlightColor.a;
      let blendedAlpha = highLightAlpha + fragColor.a * (1.0 - highLightAlpha);
      if (blendedAlpha > 0.0) {
        let highLightRatio = highLightAlpha / blendedAlpha;
        fragColor = vec4<f32>(
          mix(fragColor.rgb, picking.highlightColor.rgb, highLightRatio),
          blendedAlpha
        );
      } else {
        fragColor = vec4<f32>(fragColor.rgb, 0.0);
      }
    }
  }

  DECKGL_FILTER_COLOR(&fragColor, fragmentGeometry);
  return deckgl_premultiplied_alpha(fragColor);
}
`}var S=i(206053);let z=[0,0,0,255],O={enter:(e,t)=>t.length?t.subarray(t.length-e.length):e};class A extends o.A{getShaders(e){var t;let i=this.props._normalize||"CCW"!==this.props._windingOrder?1:0;return super.getShaders({vs:"top"===e?P:b,fs:w,source:(t=!!i,"top"===e?`\
${L()}

struct Attributes {
  @location(0) vertexPositions: vec3<f32>,
  @location(1) vertexPositions64Low: vec3<f32>,
  @location(2) elevations: f32,
  @location(3) fillColors: vec4<f32>,
  @location(4) lineColors: vec4<f32>,
  @location(5) rowIndexes: u32,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) vColor: vec4<f32>,
  @location(1) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var outp: Varyings;

  var pos = attributes.vertexPositions;
  if (solidPolygon.extruded != 0) {
    pos.z += attributes.elevations * solidPolygon.elevationScale;
  }

  geometry.worldPosition = attributes.vertexPositions;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.rowIndexes);

  let projectedPosition = project_position_to_clipspace_and_commonspace(
    pos,
    attributes.vertexPositions64Low,
    vec3<f32>(0.0)
  );
  geometry.position = projectedPosition.commonPosition;
  outp.position = projectedPosition.clipPosition;

  let normal = project_normal(vec3<f32>(0.0, 0.0, 1.0));
  geometry.normal = normal;

  let colors = select(
    attributes.fillColors,
    attributes.lineColors,
    solidPolygon.isWireframe != 0
  );
  outp.vColor = apply_polygon_color(colors, normal, geometry.position);
  outp.pickingColor = geometry.pickingColor;


  DECKGL_FILTER_GL_POSITION(&outp.position, geometry);

  return outp;
}

${I()}
`:`\
const RING_WINDING_ORDER_CW: bool = ${t?"true":"false"};

${L()}

struct Attributes {
  @location(0) positions: vec2<f32>,
  @location(1) vertexPositions: vec3<f32>,
  @location(2) vertexPositions64Low: vec3<f32>,
  @location(3) nextVertexPositions: vec3<f32>,
  @location(4) nextVertexPositions64Low: vec3<f32>,
  @location(5) vertexValid: f32,
  @location(6) elevations: f32,
  @location(7) fillColors: vec4<f32>,
  @location(8) lineColors: vec4<f32>,
  @location(9) rowIndexes: u32,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) vColor: vec4<f32>,
  @location(1) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var outp: Varyings;
  outp.position = vec4<f32>(0.0);
  outp.vColor = vec4<f32>(0.0);
  outp.pickingColor = picking_getPickingColorFromIndex(attributes.rowIndexes);

  if (attributes.vertexValid < 0.5) {
    DECKGL_FILTER_GL_POSITION(&outp.position, geometry);
    return outp;
  }

  let pos = select(attributes.nextVertexPositions, attributes.vertexPositions, RING_WINDING_ORDER_CW);
  let pos64Low = select(
    attributes.nextVertexPositions64Low,
    attributes.vertexPositions64Low,
    RING_WINDING_ORDER_CW
  );
  let nextPos = select(attributes.vertexPositions, attributes.nextVertexPositions, RING_WINDING_ORDER_CW);
  let nextPos64Low = select(
    attributes.vertexPositions64Low,
    attributes.nextVertexPositions64Low,
    RING_WINDING_ORDER_CW
  );

  let position = mix(pos, nextPos, attributes.positions.x);
  let position64Low = mix(pos64Low, nextPos64Low, attributes.positions.x);

  var worldPosition = position;
  if (solidPolygon.extruded != 0) {
    worldPosition.z += attributes.elevations * attributes.positions.y * solidPolygon.elevationScale;
  }

  geometry.worldPosition = position;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.rowIndexes);

  let projectedPosition = project_position_to_clipspace_and_commonspace(
    worldPosition,
    position64Low,
    vec3<f32>(0.0)
  );
  geometry.position = projectedPosition.commonPosition;
  outp.position = projectedPosition.clipPosition;

  let normal = project_offset_normal(vec3<f32>(
    pos.y - nextPos.y + (pos64Low.y - nextPos64Low.y),
    nextPos.x - pos.x + (nextPos64Low.x - pos64Low.x),
    0.0
  ));
  geometry.normal = normal;

  let colors = select(
    attributes.fillColors,
    attributes.lineColors,
    solidPolygon.isWireframe != 0
  );
  outp.vColor = apply_polygon_color(colors, normal, geometry.position);
  outp.pickingColor = geometry.pickingColor;


  DECKGL_FILTER_GL_POSITION(&outp.position, geometry);

  return outp;
}

${I()}
`),defines:{RING_WINDING_ORDER_CW:i},modules:[n.A,s.A,r.J,a.Ay,_]})}get wrapLongitude(){return!1}getBounds(){return this.getAttributeManager()?.getBounds(["vertexPositions"])}initializeState(){this.setState({numInstances:0,polygonTesselator:new m({fp64:this.use64bitPositions(),IndexType:Uint32Array})});let e=this.getAttributeManager(),t="webgpu"===this.context.device.type;e.add({indices:{size:1,isIndexed:!0,update:this.calculateIndices,noAlloc:!0},vertexPositions:{...this.usePositionTransforms(),size:3,type:"float64",stepMode:"dynamic",fp64:this.use64bitPositions(),transition:O,accessor:"getPolygon",update:this.calculatePositions,noAlloc:!0,shaderAttributes:{nextVertexPositions:{vertexOffset:1}}},[t?"vertexValid":"instanceVertexValid"]:{size:1,type:t?"float32":"uint16",stepMode:"instance",update:this.calculateVertexValid,noAlloc:!0},elevations:{transform:null,size:1,stepMode:"dynamic",transition:O,accessor:"getElevation",bufferGroup:"solid-polygon-instance-data"},fillColors:{transform:null,size:this.props.colorFormat.length,type:"unorm8",stepMode:"dynamic",transition:O,accessor:"getFillColor",semanticType:"color",defaultValue:z,bufferGroup:"solid-polygon-instance-data"},lineColors:{transform:null,size:this.props.colorFormat.length,type:"unorm8",stepMode:"dynamic",transition:O,accessor:"getLineColor",semanticType:"color",defaultValue:z,bufferGroup:"solid-polygon-instance-data"},rowIndexes:{size:1,type:"uint32",stepMode:"dynamic",accessor:(e,{index:t})=>e&&e.__source?e.__source.index:t,bufferGroup:"solid-polygon-instance-data"}})}getPickingInfo(e){let t=super.getPickingInfo(e),{index:i}=t,o=this.props.data;return o[0]&&o[0].__source&&(t.object=o.find(e=>e.__source.index===i)),t}disablePickingIndex(e){let t=this.props.data;if(t[0]&&t[0].__source)for(let i=0;i<t.length;i++)t[i].__source.index===e&&this._disablePickingIndex(i);else super.disablePickingIndex(e)}draw(e){let{extruded:t,filled:i,wireframe:o,elevationScale:n}=this.props,{topModel:s,sideModel:r,wireframeModel:a,polygonTesselator:l}=this.state,c=Math.max(0,l.instanceCount-1),p={extruded:!!t,elevationScale:n,isWireframe:!1};a&&o&&(a.setInstanceCount(c),a.shaderInputs.setProps({solidPolygon:{...p,isWireframe:!0}}),a.draw(this.context.renderPass,this.getModelDrawOptions(a,e))),r&&i&&(r.setInstanceCount(c),r.shaderInputs.setProps({solidPolygon:p}),r.draw(this.context.renderPass,this.getModelDrawOptions(r,e))),s&&i&&(s.setVertexCount(l.vertexCount),s.shaderInputs.setProps({solidPolygon:p}),s.draw(this.context.renderPass,this.getModelDrawOptions(s,e)))}updateState(e){super.updateState(e),this.updateGeometry(e);let{props:t,oldProps:i,changeFlags:o}=e,n=this.getAttributeManager(),s=n.attributes;s.elevations.settings.transform=t._projectionTolerance?E:null,s.fillColors.settings.transform=t._projectionTolerance?R:null,s.lineColors.settings.transform=t._projectionTolerance?R:null,(o.extensionsChanged||t.filled!==i.filled||t.extruded!==i.extruded)&&(this.state.models?.forEach(e=>e.destroy()),this.setState(this._getModels()),n.invalidateAll())}updateGeometry({props:e,oldProps:t,changeFlags:i}){let{viewport:o}=this.context,n=this.getSubdivisionStep(),s=!!(this.state.packedCrs&&o.crs?.coordinateFrame==="geocentric"),r=i.projectionChanged||this.state.subdivisionStep!==n||o.isGeospatial&&(!(0,l.b)(e.modelMatrix,t.modelMatrix,1)||!(0,l.b)(e.coordinateOrigin,t.coordinateOrigin,1)),a=e._projectionTolerance!==t._projectionTolerance||e._projectionTolerance>0&&e._normalize!==t._normalize;if(a||i.dataChanged||r||i.updateTriggersChanged&&(i.updateTriggersChanged.all||i.updateTriggersChanged.getPolygon)){let{polygonTesselator:t}=this.state,l=e.data.attributes||{},c=(0,S.A)(this.state.packedCrs);if(e._projectionTolerance&&(!c||!this.usePositionTransforms().transform||!e._normalize||l.getPolygon&&!ArrayBuffer.isView(l.getPolygon.value??l.getPolygon)||Object.keys(l).some(e=>"getPolygon"!==e)))throw Error("Projection refinement requires linear target units, normalized polygons and per-object attributes");t.updateGeometry({data:e.data,normalize:e._normalize,geometryBuffer:l.getPolygon,buffers:l,getGeometry:e.getPolygon,transform:this.usePositionTransforms().transform?.bind(this),preproject:this.state.packedCrs?e=>this.state.preproject?o.projectPosition(e,{sourceCrs:this.state.packedCrs}):this.projectPosition(e,{viewport:o,autoOffset:!1}):void 0,positionFormat:e.positionFormat,wrapLongitude:e.wrapLongitude&&!this.state.preproject&&this.state.sourceCrs?.signature==="WGS84",resolution:n,projectionTolerance:e._projectionTolerance,projectionToleranceScale:c??void 0,fp64:this.use64bitPositions(),dataChanged:r||a?void 0:i.dataChanged,full3d:e._full3d||s,geocentric:s}),this.setState({subdivisionStep:n,numInstances:t.instanceCount,startIndices:t.vertexStarts}),(!i.dataChanged||r||a)&&this.getAttributeManager().invalidateAll()}}_getModels(){let e,t,i,{id:o,filled:n,extruded:s}=this.props;if(n){let t=this.getShaders("top");t.defines={...t.defines,NON_INSTANCED_MODEL:1};let i=this.getAttributeManager().getBufferLayouts({isInstanced:!1});"webgpu"===this.context.device.type&&(i=i.filter(e=>"indices"!==e.name&&"vertexValid"!==e.name&&"instanceVertexValid"!==e.name&&"nextVertexPositions"!==e.name)),e=new c.A(this.context.device,{...t,id:`${o}-top`,topology:"triangle-list",bufferLayout:i,isIndexed:!0,isInstanced:!1,userData:{excludeAttributes:{vertexValid:!0,instanceVertexValid:!0,nextVertexPositions:!0}}})}if(s){let e=this.getAttributeManager().getBufferLayouts({isInstanced:!0});"webgpu"===this.context.device.type&&(e=e.filter(e=>"indices"!==e.name)),t=new c.A(this.context.device,{...this.getShaders("side"),id:`${o}-side`,bufferLayout:e,geometry:new p.V2({topology:"triangle-strip",attributes:{positions:{size:2,value:new Float32Array([1,0,0,0,1,1,0,1])}}}),isInstanced:!0,userData:{excludeAttributes:{indices:!0}}}),i=new c.A(this.context.device,{...this.getShaders("side"),id:`${o}-wireframe`,bufferLayout:e,geometry:new p.V2({topology:"line-strip",attributes:{positions:{size:2,value:new Float32Array([1,0,0,0,0,1,1,1])}}}),isInstanced:!0,userData:{excludeAttributes:{indices:!0}}})}return{models:[t,i,e].filter(Boolean),topModel:e,sideModel:t,wireframeModel:i}}calculateIndices(e){let{polygonTesselator:t}=this.state;e.startIndices=t.indexStarts,e.value=t.get("indices")}calculatePositions(e){let{polygonTesselator:t}=this.state;e.startIndices=t.vertexStarts,e.value=t.get("positions")}calculateVertexValid(e){let t=this.props.data.attributes?.instanceVertexValid?.value,i="webgpu"===this.context.device.type&&t?t:this.state.polygonTesselator.get("vertexValid");e.value="webgpu"===this.context.device.type&&i?Float32Array.from(i):i}}A.defaultProps={filled:!0,extruded:!1,wireframe:!1,_normalize:!0,_windingOrder:"CW",_full3d:!1,_projectionTolerance:{type:"number",value:0,min:0},elevationScale:{type:"number",min:0,value:1},getPolygon:{type:"accessor",arrow:"row",value:e=>e.polygon},getElevation:{type:"accessor",arrow:"row",value:1e3},getFillColor:{type:"accessor",arrow:"row-color",value:z},getLineColor:{type:"accessor",arrow:"row-color",value:z},material:!0},A.layerName="SolidPolygonLayer";let M=A;function E(e){if(this.props._projectionTolerance&&"number"!=typeof e)throw Error("Projection refinement requires per-object elevations");return e}function R(e){if(this.props._projectionTolerance&&("object"==typeof e?.[0]||e?.length>4))throw Error("Projection refinement requires per-object colors");return this.props._projectionTolerance&&"RGB"===this.props.colorFormat&&e?.length===4?e.slice(0,3):e}},475027(e,t,i){i.d(t,{A:()=>d});var o=i(603459),n=i(953439),s=i(73598),r=i(586982);let a=`\
layout(std140) uniform sdfUniforms {
  float gamma;
  bool enabled;
  float buffer;
  float outlineBuffer;
  vec4 outlineColor;
} sdf;
`,l={name:"sdf",vs:a,fs:a,uniformTypes:{gamma:"f32",enabled:"i32",buffer:"f32",outlineBuffer:"f32",outlineColor:"vec4<f32>"}};var c=i(920157);let p=`\
#version 300 es
#define SHADER_NAME multi-icon-layer-vertex-shader
in vec2 positions;
in vec3 instancePositions;
in vec3 instancePositions64Low;
in float instanceSizes;
in float instanceAngles;
in vec4 instanceColors;
in float rowIndexes;
in vec4 instanceIconFrames;
in float instanceColorModes;
in vec2 instanceOffsets;
in vec2 instancePixelOffset;
in vec4 instanceClipRect;
out float vColorMode;
out vec4 vColor;
out vec2 vTextureCoords;
out vec2 uv;
vec2 rotate_by_angle(vec2 vertex, float angle) {
float angle_radian = angle * PI / 180.0;
float cos_angle = cos(angle_radian);
float sin_angle = sin(angle_radian);
mat2 rotationMatrix = mat2(cos_angle, -sin_angle, sin_angle, cos_angle);
return rotationMatrix * vertex;
}
float getPixelOffsetFromAlignment(float anchor, float extent, float clipStart, float clipEnd, int mode) {
if (clipEnd < clipStart) return 0.0;
if (mode == ALIGN_MODE_START) {
return max(- (anchor + clipStart), 0.0);
}
if (mode == ALIGN_MODE_CENTER) {
float _min = max(0., anchor + clipStart);
float _max = min(extent, anchor + clipEnd);
return _min < _max ? (_min + _max) / 2.0 - anchor : 0.0;
}
if (mode == ALIGN_MODE_END) {
return min(extent - (anchor + clipEnd), 0.);
}
return 0.0;
}
void main(void) {
geometry.worldPosition = instancePositions;
geometry.uv = positions;
geometry.pickingColor = picking_getPickingColorFromIndex(rowIndexes);
uv = positions;
vec2 iconSize = instanceIconFrames.zw;
float sizePixels = clamp(
project_size_to_pixel(instanceSizes * icon.sizeScale, icon.sizeUnits),
icon.sizeMinPixels, icon.sizeMaxPixels
);
float instanceScale = sizePixels / text.fontSize;
vec2 pixelOffset = positions / 2.0 * iconSize + instanceOffsets;
pixelOffset = rotate_by_angle(pixelOffset, instanceAngles) * instanceScale;
pixelOffset += instancePixelOffset;
pixelOffset.y *= -1.0;
vec2 anchorPosScreen;
bool globeOccluded = false;
if (icon.billboard)  {
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, vec3(0.0), geometry.position);
gl_Position = project_globe_billboard_clipspace(gl_Position, geometry.position.xyz);
globeOccluded = project_globe_is_occluded(geometry.position.xyz);
anchorPosScreen = gl_Position.xy / gl_Position.w;
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
vec3 offset = vec3(pixelOffset, 0.0);
DECKGL_FILTER_SIZE(offset, geometry);
gl_Position.xy += project_pixel_size_to_clipspace(offset.xy);
} else {
vec3 offset_common = vec3(project_pixel_size(pixelOffset), 0.0);
if (text.flipY) {
offset_common.y *= -1.;
}
DECKGL_FILTER_SIZE(offset_common, geometry);
vec4 anchorPos = project_position_to_clipspace(instancePositions, instancePositions64Low, vec3(0.0));
anchorPosScreen = anchorPos.xy / anchorPos.w;
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, offset_common, geometry.position);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
}
anchorPosScreen = vec2(anchorPosScreen.x + 1.0, 1.0 - anchorPosScreen.y) / 2.0 * project.viewportSize / project.devicePixelRatio;
vec2 xy = project_size_to_pixel(instanceClipRect.xy);
vec2 wh = project_size_to_pixel(instanceClipRect.zw);
if (text.flipY) {
xy.y = -xy.y - wh.y;
}
if (text.align.x > 0 || text.align.y > 0) {
vec2 viewportPixels = project.viewportSize / project.devicePixelRatio;
vec2 scrollPixels = vec2(
getPixelOffsetFromAlignment(anchorPosScreen.x, viewportPixels.x, xy.x, xy.x + wh.x, text.align.x),
-getPixelOffsetFromAlignment(anchorPosScreen.y, viewportPixels.y, -xy.y - wh.y, -xy.y, text.align.y)
);
pixelOffset += scrollPixels;
gl_Position.xy += project_pixel_size_to_clipspace(scrollPixels);
}
if (instanceClipRect.z >= 0.) {
if (pixelOffset.x < xy.x || pixelOffset.x > xy.x + wh.x) {
gl_Position = vec4(0.0);
}
else if (text.cutoffPixels.x > 0.) {
float vpWidth = project.viewportSize.x / project.devicePixelRatio;
float l = max(anchorPosScreen.x + xy.x, 0.0);
float r = min(anchorPosScreen.x + xy.x + wh.x, vpWidth);
if (r - l < text.cutoffPixels.x) {
gl_Position = vec4(0.0);
}
}
}
if (instanceClipRect.w >= 0.) {
if (pixelOffset.y < xy.y || pixelOffset.y > xy.y + wh.y) {
gl_Position = vec4(0.0);
}
else if (text.cutoffPixels.y > 0.) {
float vpHeight = project.viewportSize.y / project.devicePixelRatio;
float t = max(anchorPosScreen.y - xy.y - wh.y, 0.0);
float b = min(anchorPosScreen.y - xy.y, vpHeight);
if (b - t < text.cutoffPixels.y) {
gl_Position = vec4(0.0);
}
}
}
if (globeOccluded) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
vTextureCoords = mix(
instanceIconFrames.xy,
instanceIconFrames.xy + iconSize,
(positions.xy + 1.0) / 2.0
) / icon.iconsTextureDim;
vColor = instanceColors;
DECKGL_FILTER_COLOR(vColor, geometry);
vColorMode = instanceColorModes;
}
`,f=`\
#version 300 es
#define SHADER_NAME multi-icon-layer-fragment-shader
precision highp float;
uniform sampler2D iconsTexture;
in vec4 vColor;
in vec2 vTextureCoords;
in vec2 uv;
out vec4 fragColor;
void main(void) {
geometry.uv = uv;
if (!bool(picking.isActive)) {
float alpha = texture(iconsTexture, vTextureCoords).a;
vec4 color = vColor;
if (sdf.enabled) {
float distance = alpha;
alpha = smoothstep(sdf.buffer - sdf.gamma, sdf.buffer + sdf.gamma, distance);
if (sdf.outlineBuffer > 0.0) {
float inFill = alpha;
float inBorder = smoothstep(sdf.outlineBuffer - sdf.gamma, sdf.outlineBuffer + sdf.gamma, distance);
color = mix(sdf.outlineColor, vColor, inFill);
alpha = inBorder;
}
}
float a = alpha * color.a;
if (a < icon.alphaCutoff) {
discard;
}
fragColor = vec4(color.rgb, a * layer.opacity);
}
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,u=function({collision:e=!1}={}){return`\
struct IconUniforms {
  sizeScale: f32,
  iconsTextureDim: vec2<f32>,
  sizeBasis: f32,
  sizeMinPixels: f32,
  sizeMaxPixels: f32,
  billboard: i32,
  sizeUnits: i32,
  alphaCutoff: f32
};

struct TextUniforms {
  cutoffPixels: vec2<f32>,
  align: vec2<i32>,
  fontSize: f32,
  flipY: i32
};

struct SdfUniforms {
  gamma: f32,
  enabled: i32,
  buffer: f32,
  outlineBuffer: f32,
  outlineColor: vec4<f32>
};

${e?`\
struct CollisionUniforms {
  sort: i32,
  enabled: i32
};
`:""}

const ALIGN_MODE_START: i32 = 1;
const ALIGN_MODE_CENTER: i32 = 2;
const ALIGN_MODE_END: i32 = 3;

@group(0) @binding(auto) var<uniform> icon: IconUniforms;
@group(0) @binding(auto) var<uniform> text: TextUniforms;
@group(0) @binding(auto) var<uniform> sdf: SdfUniforms;
${e?"@group(0) @binding(auto) var<uniform> collision: CollisionUniforms;":""}
@group(0) @binding(auto) var iconsTexture : texture_2d<f32>;
@group(0) @binding(auto) var iconsTextureSampler : sampler;
${e?`\
@group(0) @binding(auto) var collision_texture : texture_2d<f32>;
`:""}

fn rotate_by_angle(vertex: vec2<f32>, angle_deg: f32) -> vec2<f32> {
  let angle_radian = angle_deg * PI / 180.0;
  let c = cos(angle_radian);
  let s = sin(angle_radian);
  let rotation = mat2x2<f32>(vec2<f32>(c, -s), vec2<f32>(s, c));
  return rotation * vertex;
}

fn get_pixel_offset_from_alignment(
  anchor: f32,
  extent: f32,
  clipStart: f32,
  clipEnd: f32,
  mode: i32
) -> f32 {
  if (clipEnd < clipStart) {
    return 0.0;
  }
  if (mode == ALIGN_MODE_START) {
    return max(-(anchor + clipStart), 0.0);
  }
  if (mode == ALIGN_MODE_CENTER) {
    let minValue = max(0.0, anchor + clipStart);
    let maxValue = min(extent, anchor + clipEnd);
    if (minValue < maxValue) {
      return (minValue + maxValue) / 2.0 - anchor;
    }
    return 0.0;
  }
  if (mode == ALIGN_MODE_END) {
    return min(extent - (anchor + clipEnd), 0.0);
  }
  return 0.0;
}

${e?`\
fn collision_match(texCoords: vec2<f32>, pickingColor: vec3<f32>) -> f32 {
  let textureSize = vec2<i32>(textureDimensions(collision_texture));
  let pixelCoords = clamp(
    vec2<i32>(texCoords * vec2<f32>(textureSize)),
    vec2<i32>(0),
    textureSize - vec2<i32>(1)
  );
  let collisionPickingColor = textureLoad(collision_texture, pixelCoords, 0);
  let delta = dot(abs(collisionPickingColor.rgb - pickingColor), vec3<f32>(1.0));
  return step(delta, 0.001);
}

fn collision_is_visible(texCoords: vec2<f32>, pickingColor: vec3<f32>) -> f32 {
  if (collision.enabled == 0) {
    return 1.0;
  }

  var accumulator = 0.0;
  let stepSize = vec2<f32>(1.0) / project.viewportSize;

  for (var i: i32 = -2; i <= 2; i = i + 1) {
    for (var j: i32 = -2; j <= 2; j = j + 1) {
      let delta = vec2<f32>(f32(j), f32(i)) * stepSize;
      accumulator = accumulator + collision_match(texCoords + delta, pickingColor);
    }
  }

  return pow(accumulator / 25.0, 2.2);
}
`:""}

struct Attributes {
  @location(0) positions: vec2<f32>,

  @location(1) instancePositions: vec3<f32>,
  @location(2) instancePositions64Low: vec3<f32>,
  @location(3) instanceSizes: f32,
  @location(4) instanceAngles: f32,
  @location(5) instanceColors: vec4<f32>,
  @location(6) instanceIconFrames: vec4<f32>,
  @location(7) instanceColorModes: f32,
  @location(8) instanceOffsets: vec2<f32>,
  @location(9) instancePixelOffset: vec2<f32>,
  @location(10) rowIndexes: u32,
  @location(11) instanceClipRect: vec4<f32>,
  ${e?"@location(12) collisionPriorities: f32,":""}
};

struct Varyings {
  @builtin(position) position: vec4<f32>,

  @location(0) vColorMode: f32,
  @location(1) vColor: vec4<f32>,
  @location(2) vTextureCoords: vec2<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(inp: Attributes) -> Varyings {
  geometry.worldPosition = inp.instancePositions;
  geometry.uv = inp.positions;
  geometry.pickingColor = picking_getPickingColorFromIndex(inp.rowIndexes);

  var outp: Varyings;
  outp.uv = inp.positions;

  let iconSize = inp.instanceIconFrames.zw;

  let sizePixels = clamp(
    project_unit_size_to_pixel(inp.instanceSizes * icon.sizeScale, icon.sizeUnits),
    icon.sizeMinPixels, icon.sizeMaxPixels
  );
  let instanceScale = sizePixels / text.fontSize;

  var pixelOffset = inp.positions / 2.0 * iconSize + inp.instanceOffsets;
  pixelOffset = rotate_by_angle(pixelOffset, inp.instanceAngles) * instanceScale;
  pixelOffset = pixelOffset + inp.instancePixelOffset;
  pixelOffset.y = pixelOffset.y * -1.0;

  var pos: vec4<f32>;
  var anchorPosScreen: vec2<f32>;
  // Hide glyphs whose anchor is behind the globe; culling handles non-billboard glyphs
  var globeOccluded = false;
  if (icon.billboard != 0) {
    let anchorCommon = project_position_vec3_f64(inp.instancePositions, inp.instancePositions64Low);
    geometry.position = vec4<f32>(anchorCommon, 1.0);
    pos = project_position_to_clipspace(inp.instancePositions, inp.instancePositions64Low, vec3<f32>(0.0));
    pos = project_globe_billboard_clipspace(pos, anchorCommon);
    globeOccluded = project_globe_is_occluded(anchorCommon);
    anchorPosScreen = pos.xy / pos.w;

    var size = vec3<f32>(pixelOffset, 0.0);
    DECKGL_FILTER_SIZE(&size, geometry);
    let clipOffset = project_pixel_size_to_clipspace(size.xy);
    pos = vec4<f32>(pos.x + clipOffset.x, pos.y + clipOffset.y, pos.z, pos.w);
  } else {
    var offsetCommon = vec3<f32>(project_pixel_size_vec2(pixelOffset), 0.0);
    if (text.flipY != 0) {
      offsetCommon.y = offsetCommon.y * -1.0;
    }
    let anchorPos = project_position_to_clipspace(inp.instancePositions, inp.instancePositions64Low, vec3<f32>(0.0));
    anchorPosScreen = anchorPos.xy / anchorPos.w;
    DECKGL_FILTER_SIZE(&offsetCommon, geometry);
    let projected = project_position_to_clipspace_and_commonspace(inp.instancePositions, inp.instancePositions64Low, offsetCommon);
    geometry.position = projected.commonPosition;
    pos = projected.clipPosition;
  }

  anchorPosScreen = vec2<f32>(anchorPosScreen.x + 1.0, 1.0 - anchorPosScreen.y) / 2.0 *
    project.viewportSize / project.devicePixelRatio;
  var xy = project_size_vec2(inp.instanceClipRect.xy) * project.scale;
  var wh = project_size_vec2(inp.instanceClipRect.zw) * project.scale;

  if (text.flipY != 0) {
    xy.y = -xy.y - wh.y;
  }
  if (text.align.x > 0 || text.align.y > 0) {
    let viewportPixels = project.viewportSize / project.devicePixelRatio;
    let scrollPixels = vec2<f32>(
      get_pixel_offset_from_alignment(anchorPosScreen.x, viewportPixels.x, xy.x, xy.x + wh.x, text.align.x),
      -get_pixel_offset_from_alignment(anchorPosScreen.y, viewportPixels.y, -xy.y - wh.y, -xy.y, text.align.y)
    );
    pixelOffset = pixelOffset + scrollPixels;
    let scrollClipOffset = project_pixel_size_to_clipspace(scrollPixels);
    pos.x = pos.x + scrollClipOffset.x;
    pos.y = pos.y + scrollClipOffset.y;
  }

  if (inp.instanceClipRect.z >= 0.0) {
    if (pixelOffset.x < xy.x || pixelOffset.x > xy.x + wh.x) {
      pos = vec4<f32>(0.0);
    } else if (text.cutoffPixels.x > 0.0) {
      let viewportWidth = project.viewportSize.x / project.devicePixelRatio;
      let left = max(anchorPosScreen.x + xy.x, 0.0);
      let right = min(anchorPosScreen.x + xy.x + wh.x, viewportWidth);
      if (right - left < text.cutoffPixels.x) {
        pos = vec4<f32>(0.0);
      }
    }
  }
  if (inp.instanceClipRect.w >= 0.0) {
    if (pixelOffset.y < xy.y || pixelOffset.y > xy.y + wh.y) {
      pos = vec4<f32>(0.0);
    } else if (text.cutoffPixels.y > 0.0) {
      let viewportHeight = project.viewportSize.y / project.devicePixelRatio;
      let top = max(anchorPosScreen.y - xy.y - wh.y, 0.0);
      let bottom = min(anchorPosScreen.y - xy.y, viewportHeight);
      if (bottom - top < text.cutoffPixels.y) {
        pos = vec4<f32>(0.0);
      }
    }
  }

  ${e?`\
  if (collision.sort != 0) {
    pos.z = -0.001 * inp.collisionPriorities * pos.w;
  }
  `:""}

  if (globeOccluded) {
    pos = vec4<f32>(0.0, 0.0, 2.0, 1.0);
  }

  let uvMix = (inp.positions.xy + vec2<f32>(1.0, 1.0)) * 0.5;
  outp.vTextureCoords = mix(inp.instanceIconFrames.xy, inp.instanceIconFrames.xy + iconSize, uvMix) / icon.iconsTextureDim;

  outp.position = pos;
  outp.vColor = inp.instanceColors;
  outp.vColorMode = inp.instanceColorModes;
  outp.pickingColor = picking_getPickingColorFromIndex(inp.rowIndexes);

  DECKGL_FILTER_GL_POSITION(&outp.position, geometry);

  return outp;
}

@fragment
fn fragmentMain(inp: Varyings) -> @location(0) vec4<f32> {
  geometry.uv = inp.uv;
  fragmentGeometry.uv = geometry.uv;

  let texColor = textureSample(iconsTexture, iconsTextureSampler, inp.vTextureCoords);
  var alpha = texColor.a;
  var color = inp.vColor;

  if (sdf.enabled != 0) {
    let distance = alpha;
    alpha = smoothstep(sdf.buffer - sdf.gamma, sdf.buffer + sdf.gamma, distance);

    if (sdf.outlineBuffer > 0.0) {
      let inFill = alpha;
      let inBorder = smoothstep(sdf.outlineBuffer - sdf.gamma, sdf.outlineBuffer + sdf.gamma, distance);
      color = mix(sdf.outlineColor, inp.vColor, inFill);
      alpha = inBorder;
    }
  } else if (inp.vColorMode == 0.0) {
    color = texColor;
  }

  var a = alpha * color.a * layer.opacity;
  if (a < icon.alphaCutoff) {
    discard;
  }

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(inp.pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(inp.pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(inp.pickingColor, inp.position);
  }

  ${e?`\
  let collisionFade = collision_is_visible(inp.position.xy / project.viewportSize, inp.pickingColor);
  a = a * collisionFade;
  if (a <= 0.0001) {
    discard;
  }
  `:""}

  var fragColor = vec4<f32>(color.rgb, a);

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(inp.pickingColor - highlightedObjectColor))) {
      let highLightAlpha = picking.highlightColor.a;
      let blendedAlpha = highLightAlpha + fragColor.a * (1.0 - highLightAlpha);
      if (blendedAlpha > 0.0) {
        let highLightRatio = highLightAlpha / blendedAlpha;
        fragColor = vec4<f32>(
          mix(fragColor.rgb, picking.highlightColor.rgb, highLightRatio),
          blendedAlpha
        );
      } else {
        fragColor = vec4<f32>(fragColor.rgb, 0.0);
      }
    }
  }

  DECKGL_FILTER_COLOR(&fragColor, fragmentGeometry);
  return deckgl_premultiplied_alpha(fragColor);
}
`}();class g extends r.A{getShaders(){let e=super.getShaders();return{...e,modules:[...e.modules,c.Z,l],vs:p,fs:f,source:u}}initializeState(){super.initializeState();let e=this.getAttributeManager();e.attributes.instanceIconDefs.settings.update=this.calculateInstanceIconDefs,e.addInstanced({rowIndexes:{type:"uint32",size:1,bufferGroup:"icon-instance-data",accessor:(e,{index:t})=>t},instanceClipRect:{size:4,bufferGroup:"icon-instance-data",accessor:"getContentBox",defaultValue:[0,0,-1,-1]}})}updateState(e){super.updateState(e);let{props:t,oldProps:i,changeFlags:n}=e,{outlineColor:r,outlineColorUseByteColors:a}=t;if(n.extensionsChanged){this.state.fillModel?.destroy();let e="webgpu"===this.context.device.type?this._getModel(`${this.props.id}-fill`):void 0;this.setState({fillModel:e,models:e?[this.state.model,e]:[this.state.model]})}n.updateTriggersChanged&&(n.updateTriggersChanged.getIcon||n.updateTriggersChanged.getIconOffsets)&&this.getAttributeManager().invalidate("instanceIconDefs"),(r!==i.outlineColor||a!==i.outlineColorUseByteColors)&&this.setState({outlineColor:(0,s.jI)(r,a)}),!t.sdf&&t.outlineWidth&&o.A.warn(`${this.id}: fontSettings.sdf is required to render outline`)()}draw(e){let{sdf:t,smoothing:i,fontSize:o,outlineWidth:n,contentCutoffPixels:s,contentAlignHorizontal:r,contentAlignVertical:a}=this.props,{outlineColor:l}=this.state,c=n?Math.max(i,.75*(1-n)):-1,p=this.state.model,f={buffer:.75,outlineBuffer:c,gamma:i,enabled:!!t,outlineColor:l},u={contentCutoffPixels:s,contentAlignHorizontal:r,contentAlignVertical:a,fontSize:o,viewport:this.context.viewport};if(p.shaderInputs.setProps({sdf:f,text:u}),super.draw(e),t&&n){let{iconManager:t}=this.state;if(t.getTexture()){let t=this.state.fillModel||p;t.shaderInputs.setProps({sdf:{...f,outlineBuffer:.75},text:u}),this._drawModel(t,e)}}}calculateInstanceIconDefs(e,{startRow:t,endRow:i}){let{data:o,getIcon:s,getIconOffsets:r}=this.props,a=e.getVertexOffset(t),l=e.value,{iterable:c,objectInfo:p}=(0,n.X)(o,t,i);for(let t of c){p.index++;let i=s(t,p),o=r(t,p);if(i){let t=0;for(let n of Array.from(i)){let i=super.getInstanceIconDef(n);i[0]=o[2*t],i[1]+=o[2*t+1],i[6]=1,l.set(i,a),a+=e.size,t++}}}}}g.defaultProps={getIconOffsets:{type:"accessor",value:e=>e.offsets},getContentBox:{type:"accessor",value:[0,0,-1,-1]},fontSize:1,alphaCutoff:.001,smoothing:.1,outlineWidth:0,outlineColor:{type:"color",value:[0,0,0,255]},outlineColorUseByteColors:!0,contentCutoffPixels:{type:"array",value:[0,0]},contentAlignHorizontal:"none",contentAlignVertical:"none"},g.layerName="MultiIconLayer";let d=g},601592(e,t,i){i.d(t,{A:()=>v});var o=i(591222),n=i(284175),s=i(846487),r=i(119754),a=i(609350),l=i(188599),c=i(843874);let p=`\
layout(std140) uniform textBackgroundUniforms {
  bool billboard;
  float sizeScale;
  float sizeMinPixels;
  float sizeMaxPixels;
  vec4 borderRadius;
  vec4 padding;
  highp int sizeUnits;
  bool stroked;
} textBackground;
`,f={name:"textBackground",source:`\
struct TextBackgroundUniforms {
  billboard: i32,
  sizeScale: f32,
  sizeMinPixels: f32,
  sizeMaxPixels: f32,
  borderRadius: vec4<f32>,
  padding: vec4<f32>,
  sizeUnits: i32,
  stroked: i32,
};

@group(0) @binding(auto) var<uniform> textBackground: TextBackgroundUniforms;
`,vs:p,fs:p,uniformTypes:{billboard:"i32",sizeScale:"f32",sizeMinPixels:"f32",sizeMaxPixels:"f32",borderRadius:"vec4<f32>",padding:"vec4<f32>",sizeUnits:"i32",stroked:"i32"}};var u=i(920157);let g=`\
#version 300 es
#define SHADER_NAME text-background-layer-vertex-shader
in vec2 positions;
in vec3 instancePositions;
in vec3 instancePositions64Low;
in vec4 instanceRects;
in vec4 instanceClipRect;
in float instanceSizes;
in float instanceAngles;
in vec2 instancePixelOffsets;
in float instanceLineWidths;
in vec4 instanceFillColors;
in vec4 instanceLineColors;
out vec4 vFillColor;
out vec4 vLineColor;
out float vLineWidth;
out vec2 uv;
out vec2 dimensions;
vec2 rotate_by_angle(vec2 vertex, float angle) {
float angle_radian = radians(angle);
float cos_angle = cos(angle_radian);
float sin_angle = sin(angle_radian);
mat2 rotationMatrix = mat2(cos_angle, -sin_angle, sin_angle, cos_angle);
return rotationMatrix * vertex;
}
void main(void) {
geometry.worldPosition = instancePositions;
geometry.uv = positions;
geometry.pickingColor = picking_getPickingColorFromInstanceID();
uv = positions;
vLineWidth = instanceLineWidths;
float sizePixels = clamp(
project_size_to_pixel(instanceSizes * textBackground.sizeScale, textBackground.sizeUnits),
textBackground.sizeMinPixels, textBackground.sizeMaxPixels
);
float instanceScale = sizePixels / text.fontSize;
dimensions = instanceRects.zw * instanceScale + textBackground.padding.xy + textBackground.padding.zw;
vec2 pixelOffset = (positions * instanceRects.zw + instanceRects.xy) * instanceScale + mix(-textBackground.padding.xy, textBackground.padding.zw, positions);
pixelOffset = rotate_by_angle(pixelOffset, instanceAngles);
pixelOffset += instancePixelOffsets;
pixelOffset.y *= -1.0;
vec2 xy = project_size_to_pixel(instanceClipRect.xy);
vec2 wh = project_size_to_pixel(instanceClipRect.zw);
if (text.flipY) {
xy.y = -xy.y - wh.y;
}
if (instanceClipRect.z >= 0.0) {
dimensions.x = wh.x;
pixelOffset.x = xy.x + uv.x * wh.x + mix(-textBackground.padding.x, textBackground.padding.z, uv.x);
}
if (instanceClipRect.w >= 0.0) {
dimensions.y = wh.y;
float v = 1.0 - uv.y;
pixelOffset.y = xy.y + v * wh.y + mix(-textBackground.padding.y, textBackground.padding.w, v);
}
if (textBackground.billboard)  {
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, vec3(0.0), geometry.position);
gl_Position = project_globe_billboard_clipspace(gl_Position, geometry.position.xyz);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
vec3 offset = vec3(pixelOffset, 0.0);
DECKGL_FILTER_SIZE(offset, geometry);
gl_Position.xy += project_pixel_size_to_clipspace(offset.xy);
if (project_globe_is_occluded(geometry.position.xyz)) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
} else {
vec3 offset_common = vec3(project_pixel_size(pixelOffset), 0.0);
if (text.flipY) {
offset_common.y *= -1.;
}
DECKGL_FILTER_SIZE(offset_common, geometry);
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, offset_common, geometry.position);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
}
vFillColor = vec4(instanceFillColors.rgb, instanceFillColors.a * layer.opacity);
DECKGL_FILTER_COLOR(vFillColor, geometry);
vLineColor = vec4(instanceLineColors.rgb, instanceLineColors.a * layer.opacity);
DECKGL_FILTER_COLOR(vLineColor, geometry);
}
`,d=`\
#version 300 es
#define SHADER_NAME text-background-layer-fragment-shader
precision highp float;
in vec4 vFillColor;
in vec4 vLineColor;
in float vLineWidth;
in vec2 uv;
in vec2 dimensions;
out vec4 fragColor;
float round_rect(vec2 p, vec2 size, vec4 radii) {
vec2 pixelPositionCB = (p - 0.5) * size;
vec2 sizeCB = size * 0.5;
float maxBorderRadius = min(size.x, size.y) * 0.5;
vec4 borderRadius = vec4(min(radii, maxBorderRadius));
borderRadius.xy =
(pixelPositionCB.x > 0.0) ? borderRadius.xy : borderRadius.zw;
borderRadius.x = (pixelPositionCB.y > 0.0) ? borderRadius.x : borderRadius.y;
vec2 q = abs(pixelPositionCB) - sizeCB + borderRadius.x;
return -(min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - borderRadius.x);
}
float rect(vec2 p, vec2 size) {
vec2 pixelPosition = p * size;
return min(min(pixelPosition.x, size.x - pixelPosition.x),
min(pixelPosition.y, size.y - pixelPosition.y));
}
vec4 get_stroked_fragColor(float dist) {
float isBorder = smoothedge(dist, vLineWidth);
return mix(vFillColor, vLineColor, isBorder);
}
void main(void) {
geometry.uv = uv;
if (textBackground.borderRadius != vec4(0.0)) {
float distToEdge = round_rect(uv, dimensions, textBackground.borderRadius);
float shapeAlpha = smoothedge(-distToEdge, 0.0);
if (shapeAlpha == 0.0) {
discard;
}
if (textBackground.stroked) {
fragColor = get_stroked_fragColor(distToEdge);
} else {
fragColor = vFillColor;
}
fragColor.a *= shapeAlpha;
} else {
if (textBackground.stroked) {
float distToEdge = rect(uv, dimensions);
fragColor = get_stroked_fragColor(distToEdge);
} else {
fragColor = vFillColor;
}
}
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,h=`\
struct TextUniforms {
  cutoffPixels: vec2<f32>,
  align: vec2<i32>,
  fontSize: f32,
  flipY: i32,
};

@group(0) @binding(auto) var<uniform> text: TextUniforms;

fn rotate_by_angle(vertex: vec2<f32>, angle: f32) -> vec2<f32> {
  let angleRadian = radians(angle);
  let cosine = cos(angleRadian);
  let sine = sin(angleRadian);
  let rotationMatrix = mat2x2<f32>(
    vec2<f32>(cosine, -sine),
    vec2<f32>(sine, cosine)
  );
  return rotationMatrix * vertex;
}

struct Attributes {
  @builtin(instance_index) instanceIndex: u32,
  @location(0) positions: vec2<f32>,
  @location(1) instancePositions: vec3<f32>,
  @location(2) instancePositions64Low: vec3<f32>,
  @location(3) instanceSizes: f32,
  @location(4) instanceAngles: f32,
  @location(5) instanceRects: vec4<f32>,
  @location(6) instanceClipRect: vec4<f32>,
  @location(7) instancePixelOffsets: vec2<f32>,
  @location(8) instanceFillColors: vec4<f32>,
  @location(9) instanceLineColors: vec4<f32>,
  @location(10) instanceLineWidths: f32,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) vFillColor: vec4<f32>,
  @location(1) vLineColor: vec4<f32>,
  @location(2) vLineWidth: f32,
  @location(3) uv: vec2<f32>,
  @location(4) dimensions: vec2<f32>,
  @location(5) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  geometry.worldPosition = attributes.instancePositions;
  geometry.uv = attributes.positions;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.instanceIndex);

  var varyings: Varyings;
  varyings.uv = attributes.positions;
  varyings.vLineWidth = attributes.instanceLineWidths;

  let sizePixels = clamp(
    project_unit_size_to_pixel(
      attributes.instanceSizes * textBackground.sizeScale,
      textBackground.sizeUnits
    ),
    textBackground.sizeMinPixels,
    textBackground.sizeMaxPixels
  );
  let instanceScale = sizePixels / text.fontSize;

  varyings.dimensions = attributes.instanceRects.zw * instanceScale +
    textBackground.padding.xy + textBackground.padding.zw;

  var pixelOffset =
    (attributes.positions * attributes.instanceRects.zw + attributes.instanceRects.xy) *
      instanceScale +
    mix(-textBackground.padding.xy, textBackground.padding.zw, attributes.positions);
  pixelOffset = rotate_by_angle(pixelOffset, attributes.instanceAngles);
  pixelOffset = pixelOffset + attributes.instancePixelOffsets;
  pixelOffset.y = pixelOffset.y * -1.0;

  var xy = project_size_vec2(attributes.instanceClipRect.xy) * project.scale;
  let wh = project_size_vec2(attributes.instanceClipRect.zw) * project.scale;
  if (text.flipY != 0) {
    xy.y = -xy.y - wh.y;
  }
  if (attributes.instanceClipRect.z >= 0.0) {
    varyings.dimensions.x = wh.x;
    pixelOffset.x = xy.x + varyings.uv.x * wh.x + mix(
      -textBackground.padding.x,
      textBackground.padding.z,
      varyings.uv.x
    );
  }
  if (attributes.instanceClipRect.w >= 0.0) {
    varyings.dimensions.y = wh.y;
    // Assign the same corners in the flipped order of the default offset above so the strip
    // stays front-facing
    let v = 1.0 - varyings.uv.y;
    pixelOffset.y = xy.y + v * wh.y + mix(
      -textBackground.padding.y,
      textBackground.padding.w,
      v
    );
  }

  if (textBackground.billboard != 0) {
    let anchorCommon = project_position_vec3_f64(attributes.instancePositions, attributes.instancePositions64Low);
    geometry.position = vec4<f32>(anchorCommon, 1.0);
    var position = project_position_to_clipspace(
      attributes.instancePositions,
      attributes.instancePositions64Low,
      vec3<f32>(0.0)
    );
    position = project_globe_billboard_clipspace(position, anchorCommon);
    var size = vec3<f32>(pixelOffset, 0.0);
    DECKGL_FILTER_SIZE(&size, geometry);
    let clipOffset = project_pixel_size_to_clipspace(size.xy);
    position = vec4<f32>(
      position.x + clipOffset.x,
      position.y + clipOffset.y,
      position.z,
      position.w
    );
    // Hide backgrounds whose anchor is behind the globe; culling handles non-billboard ones
    if (project_globe_is_occluded(anchorCommon)) {
      position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    }
    varyings.position = position;
  } else {
    var offsetCommon = vec3<f32>(project_pixel_size_vec2(pixelOffset), 0.0);
    if (text.flipY != 0) {
      offsetCommon.y = offsetCommon.y * -1.0;
    }
    DECKGL_FILTER_SIZE(&offsetCommon, geometry);
    let projected = project_position_to_clipspace_and_commonspace(
      attributes.instancePositions,
      attributes.instancePositions64Low,
      offsetCommon
    );
    geometry.position = projected.commonPosition;
    varyings.position = projected.clipPosition;
  }

  varyings.vFillColor = vec4<f32>(
    attributes.instanceFillColors.rgb,
    attributes.instanceFillColors.a * layer.opacity
  );
  varyings.vLineColor = vec4<f32>(
    attributes.instanceLineColors.rgb,
    attributes.instanceLineColors.a * layer.opacity
  );
  varyings.pickingColor = geometry.pickingColor;
  DECKGL_FILTER_GL_POSITION(&varyings.position, geometry);
  return varyings;
}

fn round_rect(point: vec2<f32>, size: vec2<f32>, radii: vec4<f32>) -> f32 {
  let pixelPosition = (point - 0.5) * size;
  let halfSize = size * 0.5;
  let maxBorderRadius = min(size.x, size.y) * 0.5;
  var borderRadius = min(radii, vec4<f32>(maxBorderRadius));

  borderRadius = select(borderRadius.zwxy, borderRadius, pixelPosition.x > 0.0);
  let radius = select(borderRadius.y, borderRadius.x, pixelPosition.y > 0.0);
  let q = abs(pixelPosition) - halfSize + radius;
  return -(min(max(q.x, q.y), 0.0) + length(max(q, vec2<f32>(0.0))) - radius);
}

fn rect(point: vec2<f32>, size: vec2<f32>) -> f32 {
  let pixelPosition = point * size;
  return min(
    min(pixelPosition.x, size.x - pixelPosition.x),
    min(pixelPosition.y, size.y - pixelPosition.y)
  );
}

fn get_stroked_frag_color(
  distanceToEdge: f32,
  lineWidth: f32,
  fillColor: vec4<f32>,
  lineColor: vec4<f32>
) -> vec4<f32> {
  let isBorder = smoothedge(distanceToEdge, lineWidth);
  return mix(fillColor, lineColor, isBorder);
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
  geometry.uv = varyings.uv;
  fragmentGeometry.uv = geometry.uv;
  var fragColor: vec4<f32>;

  if (any(textBackground.borderRadius != vec4<f32>(0.0))) {
    let distanceToEdge = round_rect(
      varyings.uv,
      varyings.dimensions,
      textBackground.borderRadius
    );
    let shapeAlpha = smoothedge(-distanceToEdge, 0.0);
    if (shapeAlpha == 0.0) {
      discard;
    }
    if (textBackground.stroked != 0) {
      fragColor = get_stroked_frag_color(
        distanceToEdge,
        varyings.vLineWidth,
        varyings.vFillColor,
        varyings.vLineColor
      );
    } else {
      fragColor = varyings.vFillColor;
    }
    fragColor.a = fragColor.a * shapeAlpha;
  } else if (textBackground.stroked != 0) {
    let distanceToEdge = rect(varyings.uv, varyings.dimensions);
    fragColor = get_stroked_frag_color(
      distanceToEdge,
      varyings.vLineWidth,
      varyings.vFillColor,
      varyings.vLineColor
    );
  } else {
    fragColor = varyings.vFillColor;
  }

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(varyings.pickingColor)) {
      discard;
    }
    var extensionColor = fragColor;
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(varyings.pickingColor, varyings.position);
  }

  DECKGL_FILTER_COLOR(&fragColor, fragmentGeometry);

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(varyings.pickingColor - highlightedObjectColor))) {
      let highlightAlpha = picking.highlightColor.a;
      let blendedAlpha = highlightAlpha + fragColor.a * (1.0 - highlightAlpha);
      if (blendedAlpha > 0.0) {
        let highlightRatio = highlightAlpha / blendedAlpha;
        fragColor = vec4<f32>(
          mix(fragColor.rgb, picking.highlightColor.rgb, highlightRatio),
          blendedAlpha
        );
      } else {
        fragColor = vec4<f32>(fragColor.rgb, 0.0);
      }
    }
  }

  return deckgl_premultiplied_alpha(fragColor);
}
`,x={billboard:!0,sizeScale:1,sizeUnits:"pixels",sizeMinPixels:0,sizeMaxPixels:Number.MAX_SAFE_INTEGER,fontSize:1,borderRadius:{type:"object",value:0},padding:{type:"array",value:[0,0,0,0]},getPosition:{type:"accessor",value:e=>e.position},getSize:{type:"accessor",value:1},getAngle:{type:"accessor",value:0},getPixelOffset:{type:"accessor",value:[0,0]},getBoundingRect:{type:"accessor",value:[0,0,0,0]},getClipRect:{type:"accessor",value:[0,0,-1,-1]},getFillColor:{type:"accessor",value:[0,0,0,255]},getLineColor:{type:"accessor",value:[0,0,0,255]},getLineWidth:{type:"accessor",value:1}};class m extends o.A{getShaders(){return super.getShaders({vs:g,fs:d,source:h,modules:[n.A,s.A,r.Ay,f,u.Z]})}initializeState(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceSizes:{size:1,transition:!0,bufferGroup:"text-background-instance-data",accessor:"getSize",defaultValue:1},instanceAngles:{size:1,transition:!0,bufferGroup:"text-background-instance-data",accessor:"getAngle"},instanceRects:{size:4,bufferGroup:"text-background-instance-data",accessor:"getBoundingRect"},instanceClipRect:{size:4,bufferGroup:"text-background-instance-data",accessor:"getClipRect",defaultValue:[0,0,-1,-1]},instancePixelOffsets:{size:2,transition:!0,bufferGroup:"text-background-instance-data",accessor:"getPixelOffset"},instanceFillColors:{size:4,transition:!0,type:"unorm8",accessor:"getFillColor",defaultValue:[0,0,0,255]},instanceLineColors:{size:4,transition:!0,type:"unorm8",accessor:"getLineColor",defaultValue:[0,0,0,255]},instanceLineWidths:{size:1,transition:!0,bufferGroup:"text-background-instance-data",accessor:"getLineWidth",defaultValue:1}})}updateState(e){super.updateState(e);let{changeFlags:t}=e;t.extensionsChanged&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll())}draw(e){let{billboard:t,sizeScale:i,sizeUnits:o,sizeMinPixels:n,sizeMaxPixels:s,getLineWidth:r,fontSize:l}=this.props,{padding:c,borderRadius:p}=this.props;c.length<4&&(c=[c[0],c[1],c[0],c[1]]),Array.isArray(p)||(p=[p,p,p,p]);let f=this.state.model,u={billboard:t,stroked:!!r,borderRadius:p,padding:c,sizeUnits:a.p5[o],sizeScale:i,sizeMinPixels:n,sizeMaxPixels:s},g={fontSize:l,viewport:this.context.viewport};f.shaderInputs.setProps({textBackground:u,text:g}),f.draw(this.context.renderPass,this.getModelDrawOptions(f,e))}_getModel(){return new l.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:new c.V2({topology:"triangle-strip",vertexCount:4,attributes:{positions:{size:2,value:new Float32Array([0,1,1,1,0,0,1,0])}}}),isInstanced:!0})}}m.defaultProps=x,m.layerName="TextBackgroundLayer";let v=m},946731(e,t,i){i.d(t,{A:()=>I});var o=i(73598),n=i(259452),s=i(603459),r=i(953439),a=i(475027),l=i(701659),c=i(658974);let p={cutoff:.25,radius:12,smoothing:.1};class f{constructor(e=5){this._cache={},this._order=[],this.limit=e}get(e){let t=this._cache[e];return t&&(this._deleteOrder(e),this._appendOrder(e)),t}set(e,t){this._cache[e]?this.delete(e):Object.keys(this._cache).length===this.limit&&this.delete(this._order[0]),this._cache[e]=t,this._appendOrder(e)}delete(e){this._cache[e]&&(delete this._cache[e],this._deleteOrder(e))}_deleteOrder(e){let t=this._order.indexOf(e);t>=0&&this._order.splice(t,1)}_appendOrder(e){this._order.push(e)}}let u={fontFamily:"Monaco, monospace",fontWeight:"normal",characterSet:function(){let e=[];for(let t=32;t<128;t++)e.push(String.fromCharCode(t));return e}(),fontSize:64,buffer:4,sdf:!1,cutoff:.25,radius:12,smoothing:.1},g=new f(3);class d{constructor(){this.props={...u}}get atlas(){return this._atlas}get mapping(){return this._atlas&&this._atlas.mapping}setProps(e={}){Object.assign(this.props,e),e._getFontRenderer&&(this._getFontRenderer=e._getFontRenderer),this._key=`${this._getFontRenderer?"custom ":""}${this._getKey()}`;let t=function(e,t){let i;i=new Set("string"==typeof t?Array.from(t):t);let o=g.get(e);if(!o)return i;for(let e in o.mapping)i.has(e)&&i.delete(e);return i}(this._key,this.props.characterSet),i=g.get(this._key);if(i&&0===t.size){this._atlas!==i&&(this._atlas=i);return}let o=this._generateFontAtlas(t,i);this._atlas=o,g.set(this._key,o)}_generateFontAtlas(e,t){let i={...this.props,characterSet:new Set([...Object.keys(t?.mapping??{}),...e])},o=this._getFontRenderer?function({sdf:e,buffer:t,radius:i,cutoff:o,fontSize:n}){return e?Math.max(t,Math.min(Math.ceil(i*(1-o)),Math.floor((l.h4-n)/5))):t}(i):i.buffer,n=this._getFontRenderer?(0,l.hd)({settings:{...i,buffer:o},cacheKey:`deck.gl ${this._key}`,renderSettings:{mode:i.sdf?"sdf":"bitmap",threshold:i.cutoff,smoothing:i.smoothing},createRenderer:()=>this._getFontRenderer({...this.props,buffer:o})}):i.sdf?function(e={}){let{cutoff:t,radius:i,smoothing:o}={...p,...e},n=(0,l.wg)(e),s=Math.ceil(i*(1-t)),r=Math.floor((l.h4-n.fontSize)/5);n.buffer=Math.max(n.buffer,Math.min(s,r));let{fontFamily:a,fontWeight:f,fontSize:u,buffer:g}=n;return(0,l.hd)({settings:n,cacheKey:`sdf ${a} ${f} ${u} ${g} ${i} ${t}`,renderSettings:{mode:"sdf",threshold:1-t,smoothing:Math.max(0,o)},createRenderer:e=>({measure:e,draw:function({fontSize:e,buffer:t,radius:i,cutoff:o,fontFamily:n,fontWeight:s}){let r=new c.A({fontSize:e,buffer:t,radius:i,cutoff:o,fontFamily:n,fontWeight:`${s}`});return e=>{let{data:i,width:o,height:n}=r.draw(e),s=new ImageData(o,n);for(let e=0;e<i.length;e++)s.data[4*e+3]=i[e];return{data:s,left:t,top:t}}}({fontFamily:a,fontWeight:f,fontSize:u,buffer:g,radius:i,cutoff:t})})})}(i):function(e={}){let t=(0,l.wg)(e),{fontFamily:i,fontWeight:o,fontSize:n,buffer:s}=t;return(0,l.hd)({settings:t,cacheKey:`bitmap ${i} ${o} ${n} ${s}`,renderSettings:{mode:"bitmap",threshold:0,smoothing:0}})}(i),{pages:s,...r}=n,a=s[0],f=document.createElement("canvas");f.width=a.width,f.height=a.height,f.getContext("2d").drawImage(a,0,0);let u=Object.fromEntries(Object.entries(n.mapping).map(([e,t])=>[e,{...t}]));return{...r,mapping:u,data:f,height:f.height}}_getKey(){let{fontFamily:e,fontWeight:t,fontSize:i,buffer:o,sdf:n,radius:s,cutoff:r}=this.props;return n?`${e} ${t} ${i} ${o} ${s} ${r}`:`${e} ${t} ${i} ${o}`}}let h=[];function x(e,t,i,o){let n=0;for(let s=t;s<i;s++){let t=e[s];n+=o[t]?.advance||0}return n}function m(e,t,i,o,n,s){let r=t,a=0;for(let l=t;l<i;l++){let t=x(e,l,l+1,n);a+t>o&&(r<l&&s.push(l),r=l,a=0),a+=t}return a}var v=i(601592);let y={start:1,middle:0,end:-1},_={top:1,center:0,bottom:-1};function C(e,t){return t?Array.isArray(e)?[!0,...e]:e&&"object"==typeof e?{...e,_normalizedColors:!0}:[!0,e]:e}let P=[255,255,255,255],b=[0,0,0,255],w={billboard:!0,sizeScale:1,sizeUnits:"pixels",sizeMinPixels:0,sizeMaxPixels:Number.MAX_SAFE_INTEGER,background:!1,getBackgroundColor:{type:"accessor",arrow:"row-color",value:P},getBorderColor:{type:"accessor",arrow:"row-color",value:b},getBorderWidth:{type:"accessor",arrow:"row",value:0},backgroundBorderRadius:{type:"object",value:0},backgroundPadding:{type:"array",value:[0,0,0,0]},characterSet:{type:"object",value:u.characterSet},fontFamily:u.fontFamily,fontWeight:u.fontWeight,lineHeight:1,outlineWidth:{type:"number",value:0,min:0},outlineColor:{type:"color",value:b},fontSettings:{type:"object",value:{},compare:1},wordBreak:"break-word",maxWidth:{type:"number",value:-1},contentCutoffPixels:{type:"array",value:[0,0]},contentAlignHorizontal:"none",contentAlignVertical:"none",getText:{type:"accessor",arrow:"row",value:e=>e.text},getPosition:{type:"accessor",arrow:"row",value:e=>e.position},getColor:{type:"accessor",arrow:"row-color",value:b},getSize:{type:"accessor",arrow:"row",value:32},getAngle:{type:"accessor",arrow:"row",value:0},getTextAnchor:{type:"accessor",arrow:"row",value:"middle"},getAlignmentBaseline:{type:"accessor",arrow:"row",value:"center"},getPixelOffset:{type:"accessor",arrow:"row",value:[0,0]},getContentBox:{type:"accessor",arrow:"row",value:[0,0,-1,-1]}};class L extends n.A{constructor(){super(...arguments),this.getBoundingRect=(e,t)=>{let{size:[i,o]}=this.transformParagraph(e,t),{getTextAnchor:n,getAlignmentBaseline:s}=this.props;return[(y["function"==typeof n?n(e,t):n]-1)*i/2,(_["function"==typeof s?s(e,t):s]-1)*o/2,i,o]},this.getIconOffsets=(e,t)=>{let{getTextAnchor:i,getAlignmentBaseline:o}=this.props,{x:n,y:s,rowWidth:r,size:[,a]}=this.transformParagraph(e,t),l=y["function"==typeof i?i(e,t):i],c=_["function"==typeof o?o(e,t):o],p=n.length,f=Array(2*p),u=0;for(let e=0;e<p;e++)f[u++]=(l-1)*r[e]/2+n[e],f[u++]=(c-1)*a/2+s[e];return f}}initializeState(){this.state={styleVersion:0,fontAtlasManager:new d},this.props.maxWidth>0&&s.A.once(1,"v8.9 breaking change: TextLayer maxWidth is now relative to text size")()}updateState(e){let{props:t,oldProps:i,changeFlags:o}=e;(o.dataChanged||o.updateTriggersChanged&&(o.updateTriggersChanged.all||o.updateTriggersChanged.getText))&&this._updateText(),(this._updateFontAtlas()||t.lineHeight!==i.lineHeight||t.wordBreak!==i.wordBreak||t.maxWidth!==i.maxWidth)&&this.setState({styleVersion:this.state.styleVersion+1})}getPickingInfo({info:e}){return e.object=e.index>=0?this.props.data[e.index]:null,e}_updateFontAtlas(){let{fontSettings:e,fontFamily:t,fontWeight:i,_getFontRenderer:o}=this.props,{fontAtlasManager:n,characterSet:s}=this.state,r={...e,characterSet:s,fontFamily:t,fontWeight:i,_getFontRenderer:o};if(!n.mapping)return n.setProps(r),!0;for(let e in r)if(r[e]!==n.props[e])return n.setProps(r),!0;return!1}_updateText(){let e,{data:t,characterSet:i}=this.props,o=t.attributes?.getText,n=this.props.getText,s=t.startIndices,a="auto"===i&&new Set;if(o&&s){let{texts:i,characterCount:r}=function({value:e,length:t,stride:i,offset:o,startIndices:n,characterSet:s}){let r=e.BYTES_PER_ELEMENT,a=i?i/r:1,l=o?o/r:0,c=n[t]||Math.ceil((e.length-l)/a),p=s&&new Set,f=Array(t),u=e;if(a>1||l>0){u=new e.constructor(c);for(let t=0;t<c;t++)u[t]=e[t*a+l]}for(let e=0;e<t;e++){let t=n[e],i=n[e+1]||c,o=u.subarray(t,i);f[e]=String.fromCodePoint.apply(null,o),p&&o.forEach(p.add,p)}if(p)for(let e of p)s.add(String.fromCodePoint(e));return{texts:f,characterCount:c}}({...ArrayBuffer.isView(o)?{value:o}:o,length:t.length,startIndices:s,characterSet:a});e=r,n=(e,{index:t})=>i[t]}else{let{iterable:i,objectInfo:o}=(0,r.X)(t);for(let t of(s=[0],e=0,i)){o.index++;let i=Array.from(n(t,o)||"");a&&i.forEach(a.add,a),e+=i.length,s.push(e)}}this.setState({getText:n,startIndices:s,numInstances:e,characterSet:a||i})}transformParagraph(e,t){let{fontAtlasManager:i}=this.state,o=i.mapping,{baselineOffset:n}=i.atlas,{fontSize:r}=i.props,a=this.state.getText,{wordBreak:l,lineHeight:c,maxWidth:p}=this.props;return function(e,t,i,o,n,r){let a=Array.from(e),l=a.length,c=Array(l),p=Array(l),f=Array(l),u=("break-word"===o||"break-all"===o)&&isFinite(n)&&n>0,g=[0,0],d=[0,0],v=0,y=t+i/2,_=0,C=0;for(let e=0;e<=l;e++){let t=a[e];if(("\n"===t||e===l)&&(C=e),C>_){let e=u?function(e,t,i,o,n=0,s){void 0===s&&(s=e.length);let r=[];return"break-all"===t?m(e,n,s,i,o,r):!function(e,t,i,o,n,s){let r=t,a=t,l=t,c=0;for(let p=t;p<i;p++)if(" "===e[p]?l=p+1:(" "===e[p+1]||p+1===i)&&(l=p+1),l>a){let t=x(e,a,l,n);c+t>o&&(r<a&&(s.push(a),r=a,c=0),t>o&&(t=m(e,a,l,o,n,s),r=s[s.length-1])),a=l,c+=t}}(e,n,s,i,o,r),r}(a,o,n,r,_,C):h;for(let t=0;t<=e.length;t++){let o=0===t?_:e[t-1],n=t<e.length?e[t]:C;!function(e,t,i,o,n,r){let a=0,l=0;for(let n=t;n<i;n++){let t=o[e[n]];t&&(l=Math.max(l,t.height))}for(let r=t;r<i;r++){let t=e[r],i=o[t];i?(n[r]=a+i.anchorX,a+=i.advance):(s.A.warn(`Missing character: ${t} (${t.codePointAt(0)})`)(),n[r]=a,a+=32)}r[0]=a,r[1]=l}(a,o,n,r,c,d);for(let e=o;e<n;e++)p[e]=y,f[e]=d[0];v++,y+=i,g[0]=Math.max(g[0],d[0])}_=C}"\n"===t&&(c[_]=0,p[_]=0,f[_]=0,_++)}return g[1]=v*i,{x:c,y:p,rowWidth:f,size:g}}(a(e,t)||"",n,c*r,l,p*r,o)}getUniformTransitionValue(e,t){return"outlineColor"===e?(0,o.jI)(t,!this.usesNormalizedColors()||t===b):super.getUniformTransitionValue(e,t)}renderLayers(){let{startIndices:e,numInstances:t,getText:i,fontAtlasManager:{atlas:o,mapping:n},styleVersion:s}=this.state,{data:r,_dataDiff:l,getPosition:c,getColor:p,getSize:f,getAngle:g,getPixelOffset:d,getBackgroundColor:h,getBorderColor:x,getBorderWidth:m,getContentBox:y,backgroundBorderRadius:_,backgroundPadding:w,background:L,billboard:I,fontSettings:S,outlineWidth:z,outlineColor:O,sizeScale:A,sizeUnits:M,sizeMinPixels:E,sizeMaxPixels:R,contentCutoffPixels:k,contentAlignHorizontal:T,contentAlignVertical:F,transitions:j,updateTriggers:G}=this.props,D=this.getSubLayerColorAccessor(p,b),B=this.getSubLayerColorAccessor(h,P),W=this.getSubLayerColorAccessor(x,b),N=this.getSubLayerClass("characters",a.A),U=this.getSubLayerClass("background",v.A),{fontSize:V}=this.state.fontAtlasManager.props;return[L&&new U({getFillColor:B,getLineColor:W,getLineWidth:m,borderRadius:_,padding:w,getPosition:c,getSize:f,getAngle:g,getPixelOffset:d,getClipRect:y,billboard:I,sizeScale:A,sizeUnits:M,sizeMinPixels:E,sizeMaxPixels:R,fontSize:V,transitions:j&&{getPosition:j.getPosition,getAngle:j.getAngle,getSize:j.getSize,getFillColor:j.getBackgroundColor,getLineColor:j.getBorderColor,getLineWidth:j.getBorderWidth,getPixelOffset:j.getPixelOffset}},this.getSubLayerProps({id:"background",updateTriggers:{getPosition:G.getPosition,getAngle:G.getAngle,getSize:G.getSize,getFillColor:C(G.getBackgroundColor,this.usesNormalizedColors()),getLineColor:C(G.getBorderColor,this.usesNormalizedColors()),getLineWidth:G.getBorderWidth,getPixelOffset:G.getPixelOffset,getBoundingRect:{getText:G.getText,getTextAnchor:G.getTextAnchor,getAlignmentBaseline:G.getAlignmentBaseline,styleVersion:s}}}),{data:r.attributes&&r.attributes.background?{length:r.length,attributes:r.attributes.background}:r,_dataDiff:l,autoHighlight:!1,getBoundingRect:this.getBoundingRect}),new N({sdf:S.sdf,smoothing:Number.isFinite(S.smoothing)?S.smoothing:u.smoothing,outlineWidth:z/(S.radius||u.radius),outlineColor:O,outlineColorUseByteColors:!this.isUniformTransitionValue("outlineColor")&&(!this.usesNormalizedColors()||O===b),iconAtlas:o,iconMapping:n,getPosition:c,getColor:D,getSize:f,getAngle:g,getPixelOffset:d,getContentBox:y,billboard:I,sizeScale:A,sizeUnits:M,sizeMinPixels:E,sizeMaxPixels:R,fontSize:V,contentCutoffPixels:k,contentAlignHorizontal:T,contentAlignVertical:F,transitions:j&&{getPosition:j.getPosition,getAngle:j.getAngle,getColor:j.getColor,getSize:j.getSize,getPixelOffset:j.getPixelOffset,getContentBox:j.getContentBox}},this.getSubLayerProps({id:"characters",updateTriggers:{all:G.getText,getPosition:G.getPosition,getAngle:G.getAngle,getColor:C(G.getColor,this.usesNormalizedColors()),getSize:G.getSize,getPixelOffset:G.getPixelOffset,getContentBox:G.getContentBox,getIconOffsets:{getTextAnchor:G.getTextAnchor,getAlignmentBaseline:G.getAlignmentBaseline,styleVersion:s}}}),{data:r,_dataDiff:l,startIndices:e,numInstances:t,getIconOffsets:this.getIconOffsets,getIcon:i})]}static set fontAtlasCacheLimit(e){s.A.assert(Number.isFinite(e)&&e>=3,"Invalid cache limit"),g=new f(e)}}L.defaultProps=w,L.layerName="TextLayer";let I=L},920157(e,t,i){i.d(t,{Z:()=>n});let o={none:0,start:1,center:2,end:3},n={name:"text",vs:`\
layout(std140) uniform textUniforms {
  highp vec2 cutoffPixels;
  highp ivec2 align;
  highp float fontSize;
  bool flipY;
} text;

#define ALIGN_MODE_START ${o.start}
#define ALIGN_MODE_CENTER ${o.center}
#define ALIGN_MODE_END ${o.end}
`,getUniforms:({contentCutoffPixels:e=[0,0],contentAlignHorizontal:t="none",contentAlignVertical:i="none",fontSize:n,viewport:s})=>({cutoffPixels:e,align:[o[t],o[i]],fontSize:n,flipY:s?.flipY??!1}),uniformTypes:{cutoffPixels:"vec2<f32>",align:"vec2<i32>",fontSize:"f32",flipY:"i32"}}},701659(e,t,i){i.d(t,{h4:()=>s,wg:()=>a,hd:()=>l});class o{cache=new Map;limit;constructor(e){this.limit=e}grow(e){this.limit=Math.max(this.limit,e)}get(e){let t=this.cache.get(e);if(void 0!==t)return this.cache.delete(e),this.cache.set(e,t),t}set(e,t){for(this.cache.has(e)&&this.cache.delete(e),this.cache.set(e,t);this.cache.size>this.limit;){let e=this.cache.keys().next().value;if(void 0===e)break;this.cache.delete(e)}}}let n={fontFamily:"Monaco, monospace",fontWeight:"normal",characterSet:function(){let e=[];for(let t=32;t<128;t++)e.push(String.fromCharCode(t));return e}(),fontSize:64,buffer:4},s=1024,r=new o(3);function a(e){return{...n,...e}}function l(e){let{settings:t,cacheKey:i,renderSettings:o}=e;if(void 0===i)return c(e,new Set(t.characterSet));let n=function(e,t){let i=new Set("string"==typeof t?Array.from(t):t),o=r.get(e);if(!o)return i;for(let e in o.mapping)i.delete(e);return i}(i,t.characterSet),s=r.get(i);if(s&&0===n.size)return{...s,renderSettings:o};let a=c(e,n,s);return r.set(i,a),a}function c(e,t,i){let{settings:o,renderSettings:n,createRenderer:r}=e,{fontFamily:a,fontWeight:l,fontSize:c,buffer:f}=o,u=i?.pages[0];u||((u=function(e){if("u">typeof OffscreenCanvas)return new OffscreenCanvas(e,0);if("u"<typeof document)throw Error("Font atlas builders require OffscreenCanvas or a browser-like document");return document.createElement("canvas")}(s)).width=s);let g=u.getContext("2d",{willReadFrequently:!0});if(!g)throw Error("Font atlas builders require a 2D canvas context");p(g,a,c,l);let d=e=>(function(e,t,i){if(void 0===i){let i=e.measureText("A");return i.fontBoundingBoxAscent?{advance:0,width:0,ascent:Math.ceil(i.fontBoundingBoxAscent),descent:Math.ceil(i.fontBoundingBoxDescent)}:{advance:0,width:0,ascent:.9*t,descent:.3*t}}let o=e.measureText(i);return o.actualBoundingBoxAscent?{advance:o.width,width:Math.ceil(o.actualBoundingBoxRight-o.actualBoundingBoxLeft),ascent:Math.ceil(o.actualBoundingBoxAscent),descent:Math.ceil(o.actualBoundingBoxDescent)}:{advance:o.width,width:o.width,ascent:.9*t,descent:.3*t}})(g,c,e),h=r?.(d),{mapping:x,canvasHeight:m,xOffset:v,yOffsetMin:y,yOffsetMax:_}=function({characterSet:e,measureText:t,buffer:i,maxCanvasWidth:o,mapping:n={},xOffset:s=0,yOffsetMin:r=0,yOffsetMax:a=0}){var l;let c=s,p=r,f=a;for(let s of e){if(n[s])continue;let{advance:e,width:r,ascent:a,descent:l}=t(s),u=a+l;c+r+2*i>o&&(c=0,p=f),n[s]={x:c+i,y:p+i,width:r,height:u,atlasPage:0,advance:e,anchorX:r/2,anchorY:a,layoutOffsetX:0,layoutOffsetY:-a},c+=r+2*i,f=Math.max(f,p+u+2*i)}return{mapping:n,xOffset:c,yOffsetMin:p,yOffsetMax:f,canvasHeight:Math.max(1,0===(l=f)?0:Math.pow(2,Math.ceil(Math.log2(l))))}}({measureText:e=>h?h.measure(e):d(e),buffer:f,characterSet:t,maxCanvasWidth:s,...i&&{mapping:i.mapping,xOffset:i.xOffset,yOffsetMin:i.yOffsetMin,yOffsetMax:i.yOffsetMax}});if(u.height!==m){let e=u.height>0?g.getImageData(0,0,u.width,u.height):null;u.height=m,e&&g.putImageData(e,0,0)}p(g,a,c,l),function(e,t,i,o){if(!o){for(let o of t){let t=i[o];e.fillText(o,t.x,t.y+t.anchorY)}return}for(let n of t){let t=i[n],s=t.width,{data:r,left:a=0,top:l=0,layoutOffsetX:c}=o.draw(n),p=t.x-a,f=t.y-l,u=Math.max(0,Math.round(p)),g=Math.max(0,Math.round(f)),d=Math.min(r.width,e.canvas.width-u),h=Math.min(r.height,e.canvas.height-g);e.putImageData(r,u,g,0,0,d,h),t.x=u,t.y=g,t.width=d,t.height=h,t.anchorX+=d/2-a-s/2,t.anchorY+=l,t.layoutOffsetX=c??(t.layoutOffsetX??0)+u-p-a,t.layoutOffsetY=(t.layoutOffsetY??0)+g-f-l}}(g,t,x,h);let C=h?h.measure():d();return{baselineOffset:(C.ascent-C.descent)/2,lineHeight:c,xOffset:v,yOffsetMin:y,yOffsetMax:_,mapping:x,renderSettings:n,pages:[u],width:u.width,height:u.height}}function p(e,t,i,o){e.font=`${o} ${i}px ${t}`,e.fillStyle="#000",e.textBaseline="alphabetic",e.textAlign="left"}},658974(e,t,i){i.d(t,{A:()=>n});let o=new Float64Array(256);for(let e=0;e<256;e++){let t=.5-Math.pow(e/255,1/2.2);o[e]=t*Math.abs(t)}o[255]=-1e20;class n{constructor({fontSize:e=24,buffer:t=3,radius:i=8,cutoff:o=.25,fontFamily:n="sans-serif",fontWeight:s="normal",fontStyle:r="normal",lang:a=null}={}){t=this.buffer=Math.round(t),this.radius=i,this.cutoff=o,this.lang=a;let l=this.size=Math.ceil(e)+4*t,c=this._createCanvas(l),p=this.ctx=c.getContext("2d",{willReadFrequently:!0});p.font=`${r} ${s} ${e}px ${n}`,p.textBaseline="alphabetic",p.textAlign="left",p.fillStyle="black",a&&(p.lang=a);let f=(this.maxGlyphDim=l-t)+2*t;this.gridOuter=new Float64Array(f*f),this.gridInner=new Float64Array(f*f),this.f=new Float64Array(f),this.z=new Float64Array(f+1),this.v=new Uint16Array(f)}_createCanvas(e){if("u">typeof OffscreenCanvas)return new OffscreenCanvas(e,e);let t=document.createElement("canvas");return t.width=t.height=e,t}draw(e){let{width:t,actualBoundingBoxAscent:i,actualBoundingBoxDescent:n,actualBoundingBoxLeft:r,actualBoundingBoxRight:a}=this.ctx.measureText(e),l=Math.ceil(i),c=Math.floor(-r),p=Math.max(0,Math.min(this.maxGlyphDim,Math.ceil(a)-c)),f=Math.max(0,Math.min(this.maxGlyphDim,l+Math.ceil(n))),u=p+2*this.buffer,g=f+2*this.buffer,d=u*g,h=new Uint8ClampedArray(d),x={data:h,width:u,height:g,glyphWidth:p,glyphHeight:f,glyphTop:l,glyphLeft:c,glyphAdvance:t};if(0===p||0===f)return x;let{ctx:m,buffer:v,gridInner:y,gridOuter:_}=this;m.clearRect(v,v,p,f),m.fillText(e,v-c,v+l);let C=m.getImageData(v,v,p,f);_.fill(1e20,0,d),y.fill(0,0,d);let P=3;for(let e=0;e<f;e++){let t=(e+v)*u+v;for(let e=0;e<p;e++,P+=4,t++){let e=C.data[P];if(0===e)continue;let i=o[e];_[t]=Math.max(0,i),y[t]=Math.max(0,-i)}}s(_,0,0,u,g,u,this.f,this.v,this.z,v);let b=Math.min(v,1);s(y,v-b,v-b,p+2*b,f+2*b,u,this.f,this.v,this.z);let w=255/this.radius,L=255*(1-this.cutoff);for(let e=0;e<d;e++){let t=Math.sqrt(_[e])-Math.sqrt(y[e]);h[e]=L-w*t}return x}}function s(e,t,i,o,n,a,l,c,p,f=0){for(let s=t+f;s<t+o-f;s++)r(e,i*a+s,a,n,l,c,p);for(let s=i;s<i+n;s++)r(e,s*a+t,1,o,l,c,p)}function r(e,t,i,o,n,s,r){s[0]=0,r[0]=-1e20,r[1]=1e20,n[0]=e[t];for(let a=1,l=0;a<o;a++){let o,c=n[a]=e[t+a*i],p=a*a;do{let e=s[l];o=(c-n[e]+p-e*e)/(a-e)/2}while(o<=r[l]&&--l>-1)s[++l]=a,r[l]=o,r[l+1]=1e20}for(let a=0,l=0;a<o;a++){for(;r[l+1]<a;)l++;let o=s[l],c=a-o;e[t+a*i]=n[o]+c*c}}},353248(e,t,i){i.d(t,{A:()=>r,e:()=>s});var o=i(488641),n=i(648918);function s(e,t={}){let i={maximumDepth:g(t.maximumDepth,64,"maximumDepth"),maximumElements:g(t.maximumElements,1e8,"maximumElements"),memberEnds:t.captureMembers?[]:void 0,elementCount:0,normalizeEmptyPoints:t.normalizeEmptyPoints??!1},r=function e(t,i,s,r){let a;if(r>s.maximumDepth)throw Error("WKB geometry nesting exceeds maximumDepth");let l=(0,n.Wo)(t,i),g=l.bodyByteOffset,{dimension:d,geometryType:h,littleEndian:x,srid:m}=l,v=(0,o.f)(d),y=()=>{c(t,g,8*v);let e=Array(v);for(let i=0;i<v;i++)e[i]=t.getFloat64(g,x),g+=8;return e},_=()=>{c(t,g,4);let e=t.getUint32(g,x);if(g+=4,s.elementCount+=e,s.elementCount>s.maximumElements)throw Error("WKB element count exceeds maximumElements");return e},C=()=>Array.from({length:_()},y);switch(h){case"Point":{let e=y();a={type:"Point",coordinates:s.normalizeEmptyPoints&&e.every(Number.isNaN)?[]:e};break}case"LineString":a={type:"LineString",coordinates:C()};break;case"Polygon":a={type:"Polygon",coordinates:Array.from({length:_()},C)};break;case"MultiPoint":case"MultiLineString":case"MultiPolygon":case"GeometryCollection":{let i=[],o=_();0===r&&s.memberEnds?.push(g);for(let n=0;n<o;n++){let o=e(t,g,s,r+1);i.push(o.geometry),g=o.offset,0===r&&s.memberEnds?.push(g)}a="MultiPoint"===h?{type:"MultiPoint",coordinates:i.map(p).map(e=>e.coordinates)}:"MultiLineString"===h?{type:"MultiLineString",coordinates:i.map(f).map(e=>e.coordinates)}:"MultiPolygon"===h?{type:"MultiPolygon",coordinates:i.map(u).map(e=>e.coordinates)}:{type:"GeometryCollection",geometries:i}}}return{geometry:a,offset:g,dimension:d,...void 0===m?{}:{srid:m}}}(new DataView(e.buffer,e.byteOffset,e.byteLength),0,i,0);if(r.offset!==e.byteLength)throw Error("WKB contains trailing bytes");return{...i.memberEnds?.length?{members:i.memberEnds.slice(1).map((t,o)=>e.subarray(i.memberEnds[o],t))}:{},geometry:r.geometry,byteLength:r.offset,dimension:r.dimension,...void 0===r.srid?{}:{srid:r.srid}}}function r(e,t){let i=[];return"geometry"in e?a(i,e.geometry,t??e.dimension,void 0===t?e.children:void 0):a(i,e,t??(0,o.a)(e)),Uint8Array.from(i)}function a(e,t,i,n){e.push(1);let s=(0,o.f)(i),r="xyz"===i?1e3:"xym"===i?2e3:3e3*("xyzm"===i);l(e,["Point","LineString","Polygon","MultiPoint","MultiLineString","MultiPolygon","GeometryCollection"].indexOf(t.type)+1+r);let c=t=>{for(let i=0;i<s;i++)!function(e,t){let i=new ArrayBuffer(8);new DataView(i).setFloat64(0,t,!0),e.push(...new Uint8Array(i))}(e,t[i]??0)},p=t=>{for(let i of(l(e,t.length),t))c(i)};switch(t.type){case"Point":c(0===t.coordinates.length?Array(s).fill(NaN):t.coordinates);break;case"LineString":p(t.coordinates);break;case"Polygon":for(let i of(l(e,t.coordinates.length),t.coordinates))p(i);break;case"MultiPoint":for(let o of(l(e,t.coordinates.length),t.coordinates))a(e,{type:"Point",coordinates:o},i);break;case"MultiLineString":for(let o of(l(e,t.coordinates.length),t.coordinates))a(e,{type:"LineString",coordinates:o},i);break;case"MultiPolygon":for(let o of(l(e,t.coordinates.length),t.coordinates))a(e,{type:"Polygon",coordinates:o},i);break;case"GeometryCollection":if(l(e,t.geometries.length),n&&n.length!==t.geometries.length)throw Error("WKB collection metadata must match its geometry members");for(let[o,s]of t.geometries.entries()){let t=n?.[o];a(e,s,t?.dimension??i,t?.children)}}}function l(e,t){e.push(255&t,t>>>8&255,t>>>16&255,t>>>24&255)}function c(e,t,i){if(t+i>e.byteLength)throw Error("Unexpected end of WKB")}function p(e){if("Point"!==e.type)throw Error("WKB MultiPoint contains a non-Point child");return e}function f(e){if("LineString"!==e.type)throw Error("WKB MultiLineString contains a non-LineString child");return e}function u(e){if("Polygon"!==e.type)throw Error("WKB MultiPolygon contains a non-Polygon child");return e}function g(e,t,i){let o=e??t;if(!Number.isSafeInteger(o)||o<0)throw Error(`${i} must be a non-negative safe integer`);return o}},78662(e,t,i){i.d(t,{I:()=>s});let o={POINT:"Point",LINESTRING:"LineString",POLYGON:"Polygon",MULTIPOINT:"MultiPoint",MULTILINESTRING:"MultiLineString",MULTIPOLYGON:"MultiPolygon",GEOMETRYCOLLECTION:"GeometryCollection"},n=/^\s*(?:SRID\s*=\s*(\d+)\s*;\s*)?([a-z]+)(?:\s+(ZM|Z|M)\b)?\s*(?=\(|EMPTY\b)/i;function s(e){let t=n.exec(e);if(!t)return null;let i=o[t[2].toUpperCase()];if(!i)return null;let s=void 0===t[1]?void 0:Number(t[1]);if(void 0!==s&&!Number.isSafeInteger(s))return null;let r=t[3]?.toUpperCase(),a="ZM"===r?"xyzm":"Z"===r?"xyz":"M"===r?"xym":"xy";return void 0===s?{geometryType:i,dimension:a}:{geometryType:i,dimension:a,srid:s}}},119608(e,t,i){function o(e,t,i={}){return function(e,t={}){var i;return(i=s(e,t))>0?"clockwise":i<0?"counter-clockwise":"none"}(e,i)!==t&&(function(e,t){let{start:i=0,end:o=e.length,size:n=2}=t,s=(o-i)/n,r=Math.floor(s/2);for(let t=0;t<r;++t){let o=i+t*n,r=i+(s-1-t)*n;for(let t=0;t<n;++t){let i=e[o+t];e[o+t]=e[r+t],e[r+t]=i}}}(e,i),!0)}i.d(t,{BB:()=>n,IC:()=>s,UD:()=>o});let n={x:0,y:1,z:2};function s(e,t={}){let{start:i=0,end:o=e.length,plane:r="xy"}=t,a=t.size||2,l=0,c=n[r[0]],p=n[r[1]];for(let t=i,n=o-a;t<o;t+=a)l+=(e[t+c]-e[n+c])*(e[t+p]+e[n+p]),n=t;return l/2}}}]);