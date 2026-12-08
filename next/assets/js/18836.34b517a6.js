"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["18836"],{355230(e){function t(e,t,f){f=f||2;var d,p,y,m,x,v,C,w=t&&t.length,_=w?t[0]*f:e.length,b=i(e,0,_,f,!0),P=[];if(!b||b.next===b.prev)return P;if(w&&(b=function(e,t,r,l){var c,f,d,p,h,y=[];for(c=0,f=t.length;c<f;c++)d=t[c]*l,p=c<f-1?t[c+1]*l:e.length,(h=i(e,d,p,l,!1))===h.next&&(h.steiner=!0),y.push(function(e){var t=e,i=e;do(t.x<i.x||t.x===i.x&&t.y<i.y)&&(i=t),t=t.next;while(t!==e)return i}(h));for(y.sort(n),c=0;c<y.length;c++)r=function(e,t){var i=function(e,t){var i,o,n,r=t,l=e.x,c=e.y,f=-1/0;do{if(c<=r.y&&c>=r.next.y&&r.next.y!==r.y){var d=r.x+(c-r.y)*(r.next.x-r.x)/(r.next.y-r.y);if(d<=l&&d>f&&(f=d,n=r.x<r.next.x?r:r.next,d===l))return n}r=r.next}while(r!==t)if(!n)return null;var g,p=n,h=n.x,y=n.y,m=1/0;r=n;do{l>=r.x&&r.x>=h&&l!==r.x&&s(c<y?l:f,c,h,y,c<y?f:l,c,r.x,r.y)&&(g=Math.abs(c-r.y)/(l-r.x),u(r,e)&&(g<m||g===m&&(r.x>n.x||r.x===n.x&&(i=n,o=r,0>a(i.prev,i,o.prev)&&0>a(o.next,i,i.next))))&&(n=r,m=g)),r=r.next}while(r!==p)return n}(e,t);if(!i)return t;var n=g(i,e);return o(n,n.next),o(i,i.next)}(y[c],r);return r}(e,t,b,f)),e.length>80*f){d=y=e[0],p=m=e[1];for(var L=f;L<_;L+=f)x=e[L],v=e[L+1],x<d&&(d=x),v<p&&(p=v),x>y&&(y=x),v>m&&(m=v);C=0!==(C=Math.max(y-d,m-p))?32767/C:0}return function e(t,i,n,f,d,p,y){if(t){!y&&p&&function(e,t,i,o){var n=e;do 0===n.z&&(n.z=r(n.x,n.y,t,i,o)),n.prevZ=n.prev,n.nextZ=n.next,n=n.next;while(n!==e)n.prevZ.nextZ=null,n.prevZ=null,function(e){var t,i,o,n,r,s,a,l,c=1;do{for(i=e,e=null,r=null,s=0;i;){for(s++,o=i,a=0,t=0;t<c&&(a++,o=o.nextZ);t++);for(l=c;a>0||l>0&&o;)0!==a&&(0===l||!o||i.z<=o.z)?(n=i,i=i.nextZ,a--):(n=o,o=o.nextZ,l--),r?r.nextZ=n:e=n,n.prevZ=r,r=n;i=o}r.nextZ=null,c*=2}while(s>1)}(n)}(t,f,d,p);for(var m,x,v=t;t.prev!==t.next;){if(m=t.prev,x=t.next,p?function(e,t,i,o){var n=e.prev,l=e.next;if(a(n,e,l)>=0)return!1;for(var c=n.x,f=e.x,d=l.x,u=n.y,g=e.y,p=l.y,h=c<f?c<d?c:d:f<d?f:d,y=u<g?u<p?u:p:g<p?g:p,m=c>f?c>d?c:d:f>d?f:d,x=u>g?u>p?u:p:g>p?g:p,v=r(h,y,t,i,o),C=r(m,x,t,i,o),w=e.prevZ,_=e.nextZ;w&&w.z>=v&&_&&_.z<=C;){if(w.x>=h&&w.x<=m&&w.y>=y&&w.y<=x&&w!==n&&w!==l&&s(c,u,f,g,d,p,w.x,w.y)&&a(w.prev,w,w.next)>=0||(w=w.prevZ,_.x>=h&&_.x<=m&&_.y>=y&&_.y<=x&&_!==n&&_!==l&&s(c,u,f,g,d,p,_.x,_.y)&&a(_.prev,_,_.next)>=0))return!1;_=_.nextZ}for(;w&&w.z>=v;){if(w.x>=h&&w.x<=m&&w.y>=y&&w.y<=x&&w!==n&&w!==l&&s(c,u,f,g,d,p,w.x,w.y)&&a(w.prev,w,w.next)>=0)return!1;w=w.prevZ}for(;_&&_.z<=C;){if(_.x>=h&&_.x<=m&&_.y>=y&&_.y<=x&&_!==n&&_!==l&&s(c,u,f,g,d,p,_.x,_.y)&&a(_.prev,_,_.next)>=0)return!1;_=_.nextZ}return!0}(t,f,d,p):function(e){var t=e.prev,i=e.next;if(a(t,e,i)>=0)return!1;for(var o=t.x,n=e.x,r=i.x,l=t.y,c=e.y,f=i.y,d=o<n?o<r?o:r:n<r?n:r,u=l<c?l<f?l:f:c<f?c:f,g=o>n?o>r?o:r:n>r?n:r,p=l>c?l>f?l:f:c>f?c:f,h=i.next;h!==t;){if(h.x>=d&&h.x<=g&&h.y>=u&&h.y<=p&&s(o,l,n,c,r,f,h.x,h.y)&&a(h.prev,h,h.next)>=0)return!1;h=h.next}return!0}(t)){i.push(m.i/n|0),i.push(t.i/n|0),i.push(x.i/n|0),h(t),t=x.next,v=x.next;continue}if((t=x)===v){y?1===y?e(t=function(e,t,i){var n=e;do{var r=n.prev,s=n.next.next;!l(r,s)&&c(r,n,n.next,s)&&u(r,s)&&u(s,r)&&(t.push(r.i/i|0),t.push(n.i/i|0),t.push(s.i/i|0),h(n),h(n.next),n=e=s),n=n.next}while(n!==e)return o(n)}(o(t),i,n),i,n,f,d,p,2):2===y&&function(t,i,n,r,s,f){var d=t;do{for(var p,h,y=d.next.next;y!==d.prev;){if(d.i!==y.i&&(p=d,h=y,p.next.i!==h.i&&p.prev.i!==h.i&&!function(e,t){var i=e;do{if(i.i!==e.i&&i.next.i!==e.i&&i.i!==t.i&&i.next.i!==t.i&&c(i,i.next,e,t))return!0;i=i.next}while(i!==e)return!1}(p,h)&&(u(p,h)&&u(h,p)&&function(e,t){var i=e,o=!1,n=(e.x+t.x)/2,r=(e.y+t.y)/2;do i.y>r!=i.next.y>r&&i.next.y!==i.y&&n<(i.next.x-i.x)*(r-i.y)/(i.next.y-i.y)+i.x&&(o=!o),i=i.next;while(i!==e)return o}(p,h)&&(a(p.prev,p,h.prev)||a(p,h.prev,h))||l(p,h)&&a(p.prev,p,p.next)>0&&a(h.prev,h,h.next)>0))){var m=g(d,y);d=o(d,d.next),m=o(m,m.next),e(d,i,n,r,s,f,0),e(m,i,n,r,s,f,0);return}y=y.next}d=d.next}while(d!==t)}(t,i,n,f,d,p):e(o(t),i,n,f,d,p,1);break}}}}(b,P,f,d,p,C,0),P}function i(e,t,i,o,n){var r,s;if(n===m(e,t,i,o)>0)for(r=t;r<i;r+=o)s=p(r,e[r],e[r+1],s);else for(r=i-o;r>=t;r-=o)s=p(r,e[r],e[r+1],s);return s&&l(s,s.next)&&(h(s),s=s.next),s}function o(e,t){if(!e)return e;t||(t=e);var i,o=e;do if(i=!1,!o.steiner&&(l(o,o.next)||0===a(o.prev,o,o.next))){if(h(o),(o=t=o.prev)===o.next)break;i=!0}else o=o.next;while(i||o!==t)return t}function n(e,t){return e.x-t.x}function r(e,t,i,o,n){return(e=((e=((e=((e=((e=(e-i)*n|0)|e<<8)&0xff00ff)|e<<4)&0xf0f0f0f)|e<<2)&0x33333333)|e<<1)&0x55555555)|(t=((t=((t=((t=((t=(t-o)*n|0)|t<<8)&0xff00ff)|t<<4)&0xf0f0f0f)|t<<2)&0x33333333)|t<<1)&0x55555555)<<1}function s(e,t,i,o,n,r,s,a){return(n-s)*(t-a)>=(e-s)*(r-a)&&(e-s)*(o-a)>=(i-s)*(t-a)&&(i-s)*(r-a)>=(n-s)*(o-a)}function a(e,t,i){return(t.y-e.y)*(i.x-t.x)-(t.x-e.x)*(i.y-t.y)}function l(e,t){return e.x===t.x&&e.y===t.y}function c(e,t,i,o){var n=d(a(e,t,i)),r=d(a(e,t,o)),s=d(a(i,o,e)),l=d(a(i,o,t));return!!(n!==r&&s!==l||0===n&&f(e,i,t)||0===r&&f(e,o,t)||0===s&&f(i,e,o)||0===l&&f(i,t,o))}function f(e,t,i){return t.x<=Math.max(e.x,i.x)&&t.x>=Math.min(e.x,i.x)&&t.y<=Math.max(e.y,i.y)&&t.y>=Math.min(e.y,i.y)}function d(e){return e>0?1:e<0?-1:0}function u(e,t){return 0>a(e.prev,e,e.next)?a(e,t,e.next)>=0&&a(e,e.prev,t)>=0:0>a(e,t,e.prev)||0>a(e,e.next,t)}function g(e,t){var i=new y(e.i,e.x,e.y),o=new y(t.i,t.x,t.y),n=e.next,r=t.prev;return e.next=t,t.prev=e,i.next=n,n.prev=i,o.next=i,i.prev=o,r.next=o,o.prev=r,o}function p(e,t,i,o){var n=new y(e,t,i);return o?(n.next=o.next,n.prev=o,o.next.prev=n,o.next=n):(n.prev=n,n.next=n),n}function h(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function y(e,t,i){this.i=e,this.x=t,this.y=i,this.prev=null,this.next=null,this.z=0,this.prevZ=null,this.nextZ=null,this.steiner=!1}function m(e,t,i,o){for(var n=0,r=t,s=i-o;r<i;r+=o)n+=(e[s]-e[r])*(e[r+1]+e[s+1]),s=r;return n}e.exports=t,e.exports.default=t,t.deviation=function(e,t,i,o){var n=t&&t.length,r=n?t[0]*i:e.length,s=Math.abs(m(e,0,r,i));if(n)for(var a=0,l=t.length;a<l;a++){var c=t[a]*i,f=a<l-1?t[a+1]*i:e.length;s-=Math.abs(m(e,c,f,i))}var d=0;for(a=0;a<o.length;a+=3){var u=o[a]*i,g=o[a+1]*i,p=o[a+2]*i;d+=Math.abs((e[u]-e[p])*(e[g+1]-e[u+1])-(e[u]-e[g])*(e[p+1]-e[u+1]))}return 0===s&&0===d?0:Math.abs((d-s)/s)},t.flatten=function(e){for(var t=e[0][0].length,i={vertices:[],holes:[],dimensions:t},o=0,n=0;n<e.length;n++){for(var r=0;r<e[n].length;r++)for(var s=0;s<t;s++)i.vertices.push(e[n][r][s]);n>0&&(o+=e[n-1].length,i.holes.push(o))}return i}},119122(e,t,i){i.d(t,{A:()=>S});var o=i(259452),n=i(614441),r=i(294131),s=i(206053),a=i(597506),l=i(586982),c=i(682759),f=i(70998),d=i(948314),u=i(563744);let g={circle:{type:c.A,props:{filled:"filled",stroked:"stroked",lineWidthMaxPixels:"lineWidthMaxPixels",lineWidthMinPixels:"lineWidthMinPixels",lineWidthScale:"lineWidthScale",lineWidthUnits:"lineWidthUnits",pointRadiusMaxPixels:"radiusMaxPixels",pointRadiusMinPixels:"radiusMinPixels",pointRadiusScale:"radiusScale",pointRadiusUnits:"radiusUnits",pointAntialiasing:"antialiasing",pointBillboard:"billboard",getFillColor:"getFillColor",getLineColor:"getLineColor",getLineWidth:"getLineWidth",getPointRadius:"getRadius"}},icon:{type:l.A,props:{iconAtlas:"iconAtlas",iconMapping:"iconMapping",iconSizeMaxPixels:"sizeMaxPixels",iconSizeMinPixels:"sizeMinPixels",iconSizeScale:"sizeScale",iconSizeUnits:"sizeUnits",iconAlphaCutoff:"alphaCutoff",iconBillboard:"billboard",getIcon:"getIcon",getIconAngle:"getAngle",getIconColor:"getColor",getIconPixelOffset:"getPixelOffset",getIconSize:"getSize"}},text:{type:f.A,props:{textSizeMaxPixels:"sizeMaxPixels",textSizeMinPixels:"sizeMinPixels",textSizeScale:"sizeScale",textSizeUnits:"sizeUnits",textBackground:"background",textBackgroundPadding:"backgroundPadding",textFontFamily:"fontFamily",textFontWeight:"fontWeight",textLineHeight:"lineHeight",textMaxWidth:"maxWidth",textOutlineColor:"outlineColor",textOutlineWidth:"outlineWidth",textWordBreak:"wordBreak",textCharacterSet:"characterSet",textBillboard:"billboard",textFontSettings:"fontSettings",getText:"getText",getTextAngle:"getAngle",getTextColor:"getColor",getTextPixelOffset:"getPixelOffset",getTextSize:"getSize",getTextAnchor:"getTextAnchor",getTextAlignmentBaseline:"getAlignmentBaseline",getTextBackgroundColor:"getBackgroundColor",getTextBorderColor:"getBorderColor",getTextBorderWidth:"getBorderWidth"}}},p={type:d.A,props:{lineWidthUnits:"widthUnits",lineWidthScale:"widthScale",lineWidthMinPixels:"widthMinPixels",lineWidthMaxPixels:"widthMaxPixels",lineJointRounded:"jointRounded",lineCapRounded:"capRounded",lineMiterLimit:"miterLimit",lineBillboard:"billboard",lineAntialiasing:"antialiasing",getLineColor:"getColor",getLineWidth:"getWidth"}},h={type:u.A,props:{extruded:"extruded",filled:"filled",wireframe:"wireframe",elevationScale:"elevationScale",material:"material",_full3d:"_full3d",getElevation:"getElevation",getFillColor:"getFillColor",getLineColor:"getLineColor"}};function y({type:e,props:t}){let i={};for(let o in t){let n=e.defaultProps[t[o]];i[o]=n?.type==="accessor"?{...n,arrow:o.endsWith("Color")?"row-color":"row"}:n}return i}function m(e){if(!Array.isArray(e))return e;let t=[];return(0,a.I)(e,t,0,4),t}function x(e,t,i,o){let{transitions:n,updateTriggers:r}=e.props,s=Object.getPrototypeOf(e.props),a={updateTriggers:{},transitions:n&&{[i]:n.geometry}};for(let i in t){let l=t[i],c=e.props[i];if(i.startsWith("get")){let t=i.endsWith("Color")&&o&&c!==s[i];if(c=e.getSubLayerAccessor(c),t)if("function"==typeof c){let e=c;c=(t,i)=>m(e(t,i))}else c=m(c);let f=r[i];a.updateTriggers[l]=t&&"function"==typeof c?[t,...Array.isArray(f)?f:[f]]:f,n&&(a.transitions[l]=n[i])}"textOutlineColor"===i&&o&&c!==s[i]&&(c=m(c)),a[l]=c}return a}var v=i(603459);function C(e,t,i={}){let o={pointFeatures:[],lineFeatures:[],polygonFeatures:[],polygonOutlineFeatures:[]},{startRow:n=0,endRow:r=e.length}=i;for(let i=n;i<r;i++){let n=e[i],{geometry:r}=n;if(r)if("GeometryCollection"===r.type){v.A.assert(Array.isArray(r.geometries),"GeoJSON does not have geometries array");let{geometries:e}=r;for(let r=0;r<e.length;r++)w(e[r],o,t,n,i)}else w(r,o,t,n,i)}return o}function w(e,t,i,o,n){let{type:r,coordinates:s}=e,{pointFeatures:a,lineFeatures:l,polygonFeatures:c,polygonOutlineFeatures:f}=t;if(!function(e,t){let i=_[e];for(v.A.assert(i,`Unknown GeoJSON type ${e}`);t&&--i>0;)t=t[0];return t&&Number.isFinite(t[0])}(r,s))return void v.A.warn(`${r} coordinates are malformed`)();switch(r){case"Point":a.push(i({geometry:e},o,n));break;case"MultiPoint":s.forEach(e=>{a.push(i({geometry:{type:"Point",coordinates:e}},o,n))});break;case"LineString":l.push(i({geometry:e},o,n));break;case"MultiLineString":s.forEach(e=>{l.push(i({geometry:{type:"LineString",coordinates:e}},o,n))});break;case"Polygon":c.push(i({geometry:e},o,n)),s.forEach(e=>{f.push(i({geometry:{type:"LineString",coordinates:e}},o,n))});break;case"MultiPolygon":s.forEach(e=>{c.push(i({geometry:{type:"Polygon",coordinates:e}},o,n)),e.forEach(e=>{f.push(i({geometry:{type:"LineString",coordinates:e}},o,n))})})}}let _={Point:1,MultiPoint:2,LineString:2,MultiLineString:3,Polygon:3,MultiPolygon:4};function b(){return{points:{},lines:{},polygons:{},polygonsOutline:{}}}function P(e){return e.geometry.coordinates}let L=["points","linestrings","polygons"],z={...y(g.circle),...y(g.icon),...y(g.text),...y(p),...y(h),stroked:!0,filled:!0,extruded:!1,wireframe:!1,_full3d:!1,iconAtlas:{type:"object",value:null},iconMapping:{type:"object",value:{}},getIcon:{type:"accessor",arrow:"row",value:e=>e.properties.icon},getText:{type:"accessor",arrow:"row",value:e=>e.properties.text},pointType:"circle",getRadius:{deprecatedFor:"getPointRadius"}};class I extends o.A{initializeState(){this.state={layerProps:{},features:{},featuresDiff:{}}}updateState({props:e,changeFlags:t}){if(!t.dataChanged)return;let{data:i}=this.props,o=i&&"points"in i&&"polygons"in i&&"lines"in i;this.setState({binary:o}),o?this._updateStateBinary({props:e,changeFlags:t}):this._updateStateJSON({props:e,changeFlags:t})}_updateStateBinary({props:e,changeFlags:t}){let i=function(e){let t=b(),{points:i,lines:o,polygons:n}=e,r=function(e){let t={points:null,lines:null,polygons:null};for(let i in t){let o=e[i].globalFeatureIds.value;t[i]=new Uint32Array(o)}return t}(e);t.points.data={length:i.positions.value.length/i.positions.size,attributes:{...i.attributes,getPosition:i.positions,rowIndexes:{size:1,type:"uint32",value:r.points}},properties:i.properties,numericProps:i.numericProps,featureIds:i.featureIds},t.lines.data={length:o.pathIndices.value.length-1,startIndices:o.pathIndices.value,attributes:{...o.attributes,getPath:o.positions,rowIndexes:{size:1,type:"uint32",value:r.lines}},properties:o.properties,numericProps:o.numericProps,featureIds:o.featureIds},t.lines._pathType="open";let s=Array(n.positions.value.length/n.positions.size).fill(1);for(let e of n.primitivePolygonIndices.value)s[e-1]=0;return t.polygons.data={length:n.polygonIndices.value.length-1,startIndices:n.polygonIndices.value,attributes:{...n.attributes,getPolygon:n.positions,instanceVertexValid:{size:1,value:new Uint16Array(s)},rowIndexes:{size:1,type:"uint32",value:r.polygons}},properties:n.properties,numericProps:n.numericProps,featureIds:n.featureIds},t.polygons._normalize=!1,n.triangles&&(t.polygons.data.attributes.indices=n.triangles.value),t.polygonsOutline.data={length:n.primitivePolygonIndices.value.length-1,startIndices:n.primitivePolygonIndices.value,attributes:{...n.attributes,getPath:n.positions,rowIndexes:{size:1,type:"uint32",value:r.polygons}},properties:n.properties,numericProps:n.numericProps,featureIds:n.featureIds},t.polygonsOutline._pathType="open",t}(e.data);this.setState({layerProps:i})}_updateStateJSON({props:e,changeFlags:t}){var i;let o=(i=e.data)&&Number.isInteger(i.numRows)&&Array.isArray(i.batches)&&Array.isArray(i.schema?.fields)&&"function"==typeof i.get&&"function"==typeof i.getChild?function(e){let t=e.schema.fields.find(e=>(0,n.RF)(e)?.encoding);if(!t){if(!e.numRows)return[];throw Error("GeoJsonLayer requires a GeoArrow geometry column")}let{encoding:i}=(0,n.RF)(t),o=e.getChild(t.name);return Array.from({length:e.numRows},(t,n)=>({type:"Feature",geometry:(0,r.z6)(o,n,i),properties:e.get(n)}))}(e.data):function(e){if(Array.isArray(e))return e;switch(v.A.assert(e.type,"GeoJSON does not have type"),e.type){case"Feature":return[e];case"FeatureCollection":return v.A.assert(Array.isArray(e.features),"GeoJSON does not have features array"),e.features;default:return[{geometry:e}]}}(e.data),a=this.getSubLayerRow.bind(this),l={},c={};if(Array.isArray(t.dataChanged)){let e=this.state.features;for(let t in e)l[t]=e[t].slice(),c[t]=[];for(let i of t.dataChanged){let t=C(o,a,i);for(let o in e)c[o].push((0,s.J)({data:l[o],getIndex:e=>e.__source.index,dataRange:i,replace:t[o]}))}}else l=C(o,a);let f=function(e,t){let i=b(),{pointFeatures:o,lineFeatures:n,polygonFeatures:r,polygonOutlineFeatures:s}=e;return i.points.data=o,i.points._dataDiff=t.pointFeatures&&(()=>t.pointFeatures),i.points.getPosition=P,i.lines.data=n,i.lines._dataDiff=t.lineFeatures&&(()=>t.lineFeatures),i.lines.getPath=P,i.polygons.data=r,i.polygons._dataDiff=t.polygonFeatures&&(()=>t.polygonFeatures),i.polygons.getPolygon=P,i.polygonsOutline.data=s,i.polygonsOutline._dataDiff=t.polygonOutlineFeatures&&(()=>t.polygonOutlineFeatures),i.polygonsOutline.getPath=P,i}(l,c);this.setState({features:l,featuresDiff:c,layerProps:f})}getPickingInfo(e){let t=super.getPickingInfo(e),{index:i,sourceLayer:o}=t;return t.featureType=L.find(e=>o.id.startsWith(`${this.id}-${e}-`)),i>=0&&o.id.startsWith(`${this.id}-points-text`)&&this.state.binary&&(t.index=this.props.data.points.globalFeatureIds.value[i]),t}_updateAutoHighlight(e){let t=`${this.id}-points-`,i="points"===e.featureType;for(let o of this.getSubLayers())o.id.startsWith(t)===i&&o.updateAutoHighlight(e)}_renderPolygonLayer(){let{extruded:e,wireframe:t}=this.props,{layerProps:i}=this.state,o="polygons-fill",n=this.shouldRenderSubLayer(o,i.polygons?.data)&&this.getSubLayerClass(o,h.type);if(n){let r=x(this,h.props,"getPolygon",this.usesNormalizedColors()),s=e&&t;return s||delete r.getLineColor,r.updateTriggers.lineColors=s,new n(r,this.getSubLayerProps({id:o,updateTriggers:r.updateTriggers}),i.polygons)}return null}_renderLineLayers(){let{extruded:e,stroked:t}=this.props,{layerProps:i}=this.state,o="polygons-stroke",n="linestrings",r=!e&&t&&this.shouldRenderSubLayer(o,i.polygonsOutline?.data)&&this.getSubLayerClass(o,p.type),s=this.shouldRenderSubLayer(n,i.lines?.data)&&this.getSubLayerClass(n,p.type);if(r||s){let e=x(this,p.props,"getPath",this.usesNormalizedColors());return[r&&new r(e,this.getSubLayerProps({id:o,updateTriggers:e.updateTriggers}),i.polygonsOutline),s&&new s(e,this.getSubLayerProps({id:n,updateTriggers:e.updateTriggers}),i.lines)]}return null}_renderPointLayers(){let{pointType:e}=this.props,{layerProps:t,binary:i}=this.state,{highlightedObjectIndex:o}=this.props;!i&&Number.isFinite(o)&&(o=t.points.data.findIndex(e=>e.__source.index===o));let n=new Set(e.split("+")),r=[];for(let e of n){let n=`points-${e}`,s=g[e],a=s&&this.shouldRenderSubLayer(n,t.points?.data)&&this.getSubLayerClass(n,s.type);if(a){let l=x(this,s.props,"getPosition",this.usesNormalizedColors()),c=t.points;if("text"===e&&i){let{rowIndexes:e,...t}=c.data.attributes;c={...c,data:{...c.data,attributes:t}}}r.push(new a(l,this.getSubLayerProps({id:n,updateTriggers:l.updateTriggers,highlightedObjectIndex:o}),c))}}return r}renderLayers(){let{extruded:e}=this.props,t=this._renderPolygonLayer();return[!e&&t,this._renderLineLayers(),this._renderPointLayers(),e&&t]}getSubLayerAccessor(e){let{binary:t}=this.state;return t&&"function"==typeof e?(t,i)=>{let{data:o,index:n}=i;return e(function(e,t){if(!e)return null;let i="startIndices"in e?e.startIndices[t]:t,o=e.featureIds.value[i];return -1!==i?function(e,t,i){let o={properties:{...e.properties[t]}};for(let t in e.numericProps)o.properties[t]=e.numericProps[t].value[i];return o}(e,o,i):null}(o,n),i)}:super.getSubLayerAccessor(e)}}I.layerName="GeoJsonLayer",I.defaultProps=z;let S=I},586982(e,t,i){i.d(t,{A:()=>M});var o=i(666260),n=i(284175),r=i(846487),s=i(119754),a=i(60608),l=i(609350),c=i(188599),f=i(603459),d=i(3770),u=i(460167),g=i(25337);let p=`\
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
`,h={name:"icon",vs:p,fs:p,uniformTypes:{sizeScale:"f32",iconsTextureDim:"vec2<f32>",sizeBasis:"f32",sizeMinPixels:"f32",sizeMaxPixels:"f32",billboard:"f32",sizeUnits:"i32",alphaCutoff:"f32",rowIndexOffset:"u32"}},y=`\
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
`,m=`\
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
`,x=`\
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
  let rotation = mat2x2<f32>(vec2<f32>(c, s), vec2<f32>(-s, c));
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
    return vec4<f32>(inp.pickingColor, 1.0);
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
`;var v=i(858682),C=i(953439);let w=()=>{},_={minFilter:"linear",mipmapFilter:"linear",magFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"},b={x:0,y:0,width:0,height:0};function P(e){return e&&(e.id||e.url)}function L(e){let{device:t}=e;"webgl"===t.type?e.generateMipmapsWebGL():"webgpu"===t.type&&t.generateMipmapsWebGPU(e)}function z(e,t,i){for(let o=0;o<t.length;o++){let{icon:n,xOffset:r}=t[o];e[P(n)]={...n,x:r,y:i}}}class I{constructor(e,{onUpdate:t=w,onError:i=w}){this._loadOptions=null,this._texture=null,this._externalTexture=null,this._mapping={},this._samplerParameters=null,this._pendingCount=0,this._autoPacking=!1,this._xOffset=0,this._yOffset=0,this._rowHeight=0,this._buffer=4,this._canvasWidth=1024,this._canvasHeight=0,this._canvas=null,this.device=e,this.onUpdate=t,this.onError=i}finalize(){this._texture?.delete(),this._texture=null}getTexture(){return this._texture||this._externalTexture}getIconMapping(e){let t=this._autoPacking?P(e):e;return this._mapping[t]||b}setProps({loadOptions:e,autoPacking:t,iconAtlas:i,iconMapping:o,textureParameters:n}){e&&(this._loadOptions=e),void 0!==t&&(this._autoPacking=t),o&&(this._mapping=o),i&&(this._texture?.delete(),this._texture=null,this._externalTexture=i),n&&(this._samplerParameters=n)}get isLoaded(){return 0===this._pendingCount}packIcons(e,t){if(!this._autoPacking||"u"<typeof document)return;let i=Object.values(function(e,t,i){if(!e||!t)return null;i=i||{};let o={},{iterable:n,objectInfo:r}=(0,C.X)(e);for(let e of n){r.index++;let n=t(e,r),s=P(n);if(!n)throw Error("Icon is missing.");if(!n.url)throw Error("Icon url is missing.");o[s]||i[s]&&n.url===i[s].url||(o[s]={...n,source:e,sourceIndex:r.index})}return o}(e,t,this._mapping)||{});if(i.length>0){let{mapping:e,xOffset:t,yOffset:o,rowHeight:n,canvasHeight:r}=function({icons:e,buffer:t,mapping:i={},xOffset:o=0,yOffset:n=0,rowHeight:r=0,canvasWidth:s}){let a=[];for(let l=0;l<e.length;l++){let c=e[l];if(!i[P(c)]){let{height:e,width:l}=c;o+l+t>s&&(z(i,a,n),o=0,n=r+n+t,r=0,a=[]),a.push({icon:c,xOffset:o}),o=o+l+t,r=Math.max(r,e)}}return a.length>0&&z(i,a,n),{mapping:i,rowHeight:r,xOffset:o,yOffset:n,canvasWidth:s,canvasHeight:Math.pow(2,Math.ceil(Math.log2(r+n+t)))}}({icons:i,buffer:this._buffer,canvasWidth:this._canvasWidth,mapping:this._mapping,rowHeight:this._rowHeight,xOffset:this._xOffset,yOffset:this._yOffset});this._rowHeight=n,this._mapping=e,this._xOffset=t,this._yOffset=o,this._canvasHeight=r,this._texture||(this._texture=this.device.createTexture({format:"rgba8unorm",data:null,width:this._canvasWidth,height:this._canvasHeight,sampler:this._samplerParameters||_,mipLevels:this.device.getMipLevelCount(this._canvasWidth,this._canvasHeight)})),this._texture.height!==this._canvasHeight&&(this._texture=function(e,t,i,o){let{width:n,height:r,device:s}=e,a=s.createTexture({format:"rgba8unorm",width:t,height:i,sampler:o,mipLevels:s.getMipLevelCount(t,i)}),l=s.createCommandEncoder();l.copyTextureToTexture({sourceTexture:e,destinationTexture:a,width:n,height:r});let c=l.finish();return s.submit(c),L(a),e.destroy(),a}(this._texture,this._canvasWidth,this._canvasHeight,this._samplerParameters||_)),this.onUpdate(!0),this._canvas=this._canvas||document.createElement("canvas"),this._loadIcons(i)}}_loadIcons(e){let t=this._canvas.getContext("2d",{willReadFrequently:!0});for(let i of e)this._pendingCount++,(0,v.H)(i.url,this._loadOptions).then(e=>{let o=P(i),n=this._mapping[o],{x:r,y:s,width:a,height:l}=n,{image:c,width:f,height:d}=function(e,t,i,o){let n=Math.min(i/t.width,o/t.height),r=Math.floor(t.width*n),s=Math.floor(t.height*n);return 1===n?{image:t,width:r,height:s}:(e.canvas.height=s,e.canvas.width=r,e.clearRect(0,0,r,s),e.drawImage(t,0,0,t.width,t.height,0,0,r,s),{image:e.canvas,width:r,height:s})}(t,e,a,l),u=r+(a-f)/2,g=s+(l-d)/2;this._texture?.copyExternalImage({image:c,x:u,y:g,width:f,height:d}),n.x=u,n.y=g,n.width=f,n.height=d,this._texture&&L(this._texture),this.onUpdate(f!==a||d!==l)}).catch(e=>{this.onError({url:i.url,source:i.source,sourceIndex:i.sourceIndex,loadOptions:this._loadOptions,error:e})}).finally(()=>{this._pendingCount--})}}let S=[0,0,0,255],O={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},sizes:{attribute:"instanceSizes",accessor:"getSize",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:S,size:4},angles:{attribute:"instanceAngles",accessor:"getAngle",arrowAccessor:!0,semantic:"scalar",size:1},pixelOffsets:{attribute:"instancePixelOffset",accessor:"getPixelOffset",arrowAccessor:!0,semantic:"vector",size:2},iconOffset:{attribute:"instanceOffsets",accessor:"iconOffset",semantic:"vector",size:2,prop:!1},iconFrame:{attribute:"instanceIconFrames",accessor:"iconFrame",semantic:"vector",size:4,prop:!1},iconMask:{attribute:"instanceColorModes",accessor:"iconMask",semantic:"vector",size:1,prop:!1}},A={positions:{type:"object",value:null,optional:!0},sizes:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},angles:{type:"object",value:null,optional:!0},pixelOffsets:{type:"object",value:null,optional:!0},iconAtlas:{type:"image",value:null,async:!0},iconMapping:{type:"object",value:{},async:!0},sizeScale:{type:"number",value:1,min:0},billboard:!0,sizeUnits:"pixels",sizeBasis:"height",sizeMinPixels:{type:"number",min:0,value:0},sizeMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},alphaCutoff:{type:"number",value:.05,min:0,max:1},getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:e=>e.position},getIcon:{type:"accessor",arrow:"row",value:e=>e.icon},getColor:{type:"accessor",arrow:!0,value:S},getSize:{type:"accessor",arrow:!0,value:1},getAngle:{type:"accessor",arrow:!0,value:0},getPixelOffset:{type:"accessor",arrow:!0,value:[0,0]},onIconError:{type:"function",value:null,optional:!0},textureParameters:{type:"object",ignore:!0,value:null}};class k extends o.A{getShaders(){let e=!!this.props.data?.attributes?.rowIndexes;return super.getShaders({vs:y,fs:m,source:function(e,t=!1){return(t?x.replace("@location(0) positions: vec2<f32>,","@builtin(vertex_index) vertexIndex: u32,").replace("  // write geometry fields",`  let quad = array(vec2<f32>(-1, 1), vec2<f32>(1, 1), vec2<f32>(-1, -1), vec2<f32>(1, -1));
  let quadPosition = quad[inp.vertexIndex];
  // write geometry fields`).replaceAll("inp.positions","quadPosition"):x).replace("PICKING_COLOR_ATTRIBUTE",e?"@location(10) rowIndexes: u32,":"").replace("PICKING_COLOR_VALUE",e?"picking_getPickingColorFromIndex(inp.rowIndexes)":"picking_getPickingColorFromIndex(inp.instanceIndex + icon.rowIndexOffset)")}(e,!!this.state?.columns),defines:e?{USE_ROW_INDEXES:!0}:{},modules:[n.A,r.A,s.Ay,h]})}initializeState(){this.state={iconManager:new I(this.context.device,{onUpdate:this._onUpdate.bind(this),onError:this._onError.bind(this)})},this._initializeAttributes()}_initializeAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceSizes:{size:1,transition:!0,bufferGroup:"icon-instance-data",accessor:"getSize",defaultValue:1},instanceIconDefs:{size:7,bufferGroup:"icon-instance-data",accessor:"getIcon",transform:this.getInstanceIconDef,shaderAttributes:{instanceOffsets:{size:2,elementOffset:0},instanceIconFrames:{size:4,elementOffset:2},instanceColorModes:{size:1,elementOffset:6}}},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,bufferGroup:"icon-instance-data",accessor:"getColor",semanticType:"color",defaultValue:S},instanceAngles:{size:1,transition:!0,bufferGroup:"icon-instance-data",accessor:"getAngle"},instancePixelOffset:{size:2,transition:!0,bufferGroup:"icon-instance-data",accessor:"getPixelOffset"},...this.props.data?.attributes?.rowIndexes?{rowIndexes:{size:1,type:"uint32",noAlloc:!0}}:{}})}updateState(e){super.updateState(e);let{props:t,oldProps:i,changeFlags:o}=e,n=this.getAttributeManager(),{iconAtlas:r,iconMapping:s,data:a,getIcon:l,textureParameters:c}=t,{iconManager:f}=this.state;if("string"==typeof r)return;let d=r||this.internalState.isAsyncPropLoading("iconAtlas");f.setProps({loadOptions:t.loadOptions,autoPacking:!d,iconAtlas:r,iconMapping:d?s:null,textureParameters:c}),d?i.iconMapping!==t.iconMapping&&n?.invalidate("getIcon"):(o.dataChanged||t.iconAtlas!==i.iconAtlas||o.updateTriggersChanged&&(o.updateTriggersChanged.all||o.updateTriggersChanged.getIcon))&&f.packIcons(a,l),!this._updateColumnState(e)&&o.extensionsChanged&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll())}_updateColumnState(e){return Object.keys(this.resolveColumns(O)).length>0?(this._updateColumns(e),!0):!!this.state.columns&&(this._destroyColumns(),this.internalState.attributeManager=super._getAttributeManager(),this._initializeAttributes(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll(),!0)}_updateColumns(e){let{props:t,oldProps:i,changeFlags:o}=e;if(t.extensions.length||Object.keys(t.transitions||{}).length)throw Error("Icon Arrow columns do not support extensions or transitions");let n=!!t.data?.attributes?.rowIndexes;if(!this.state.columns||!!i.data?.attributes?.rowIndexes!==n){this._destroyColumns(),this.state.model?.destroy(),this.state.model=void 0,this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null;let e=new a.h(this.context.device,O,"Icon",!0);this.state.columns=e;let i="webgl"===this.context.device.type?(0,d.M)(this.context.device,this._getGeometry()):void 0;this.state.arrowGeometry=i,this.state.arrowModel=new u.X(this.context.device,{...this.getShaders(),id:t.id,...i?{geometry:i}:{topology:"triangle-strip",vertexCount:4},bufferLayout:e.getBufferLayouts(n),isInstanced:!0,inferDrawCount:"instance"})}let r=(e,i)=>this.getInstanceIconDef(t.getIcon(e,i)),s={iconOffset:(e,t)=>r(e,t).slice(0,2),iconFrame:(e,t)=>r(e,t).slice(2,6),iconMask:(e,t)=>r(e,t)[6]};this.state.columns.updateIfNeeded({props:Object.assign(Object.create(t),s),oldProps:Object.assign(Object.create(i),s),changeFlags:{...o,dataChanged:o.dataChanged||(!!this.state.iconDefinitionsDirty||t.iconMapping!==i.iconMapping)&&"icon definitions changed"}},{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!0}}),this.state.iconDefinitionsDirty=!1}_destroyColumns(){this.state.columns?.destroy(),this.state.arrowModel?.destroy(),this.state.arrowGeometry?.destroy(),this.state.columns=void 0,this.state.arrowModel=void 0,this.state.arrowGeometry=void 0}getModels(){return this.state?.arrowModel?[this.state.arrowModel]:super.getModels()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return super.isLoaded&&this.state.iconManager.isLoaded&&!this.state.columns?.loading}finalizeState(e){this._destroyColumns(),super.finalizeState(e),this.state.iconManager.finalize()}draw({uniforms:e}){this._drawModel(this.state.arrowModel??this.state.model)}_drawModel(e){let{sizeScale:t,sizeBasis:i,sizeMinPixels:o,sizeMaxPixels:n,sizeUnits:r,billboard:s,alphaCutoff:a}=this.props,{iconManager:c}=this.state,f=c.getTexture();if(f){let c={rowIndexOffset:0,iconsTexture:f,iconsTextureDim:[f.width,f.height],sizeUnits:l.p5[r],sizeScale:t,sizeBasis:+("height"===i),sizeMinPixels:o,sizeMaxPixels:n,billboard:s,alphaCutoff:a};e.shaderInputs.setProps({icon:c}),this.state.columns?this.state.columns.draw(e,this.context.renderPass,t=>{e.setInstanceCount(Math.min(e.instanceCount,Math.max(0,this.getNumInstances()-t))),e.shaderInputs.setProps({icon:{rowIndexOffset:t}})}):e.draw(this.context.renderPass)}}_getGeometry(){return new g.V2({topology:"triangle-strip",attributes:{positions:{size:2,value:new Float32Array([-1,1,1,1,-1,-1,1,-1])}}})}_getModel(e=this.props.id){return new c.A(this.context.device,{...this.getShaders(),id:e,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:this._getGeometry(),isInstanced:!0})}_onUpdate(e){e?(this.state.iconDefinitionsDirty=!0,this.getAttributeManager()?.invalidate("getIcon"),this.setNeedsUpdate()):this.setNeedsRedraw()}_onError(e){let t=this.getCurrentLayer()?.props.onIconError;t?t(e):f.A.error(e.error.message)()}getInstanceIconDef(e){let{x:t,y:i,width:o,height:n,mask:r,anchorX:s=o/2,anchorY:a=n/2}=this.state.iconManager.getIconMapping(e);return[o/2-s,n/2-a,t,i,o,n,+!!r]}}k.defaultProps=A,k.layerName="IconLayer";let M=k},682759(e,t,i){i.d(t,{A:()=>z});var o=i(666260),n=i(284175),r=i(846487),s=i(119754),a=i(609350),l=i(188599),c=i(25337),f=i(460167),d=i(3770);let u=`\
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
`,g={name:"scatterplot",vs:u,fs:u,source:"",uniformTypes:{radiusScale:"f32",radiusMinPixels:"f32",radiusMaxPixels:"f32",lineWidthScale:"f32",lineWidthMinPixels:"f32",lineWidthMaxPixels:"f32",stroked:"f32",filled:"f32",antialiasing:"f32",billboard:"f32",radiusUnits:"i32",lineWidthUnits:"i32",rowIndexOffset:"u32"}},p=`\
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
`,y=`\
// Main shaders

struct ScatterplotUniforms {
  radiusScale: f32,
  radiusMinPixels: f32,
  radiusMaxPixels: f32,
  lineWidthScale: f32,
  lineWidthMinPixels: f32,
  lineWidthMaxPixels: f32,
  stroked: f32,
  filled: i32,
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

    if (scatterplot.filled != 0) {
      fragColor = mix(varyings.vFillColor, varyings.vLineColor, isLine);
    } else {
      if (isLine == 0.0) {
        discard;
      }
      fragColor = vec4<f32>(varyings.vLineColor.rgb, varyings.vLineColor.a * isLine);
    }
  } else if (scatterplot.filled == 0) {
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
    return vec4<f32>(varyings.pickingColor, 1.0);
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
`;var m=i(67645),x=i(60608);let v=[0,0,0,255],C={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},radii:{attribute:"instanceRadius",accessor:"getRadius",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},fillColors:{attribute:"instanceFillColors",accessor:"getFillColor",arrowAccessor:!0,semantic:"color",defaultColor:v,size:4},lineColors:{attribute:"instanceLineColors",accessor:"getLineColor",arrowAccessor:!0,semantic:"color",defaultColor:v,size:4},lineWidths:{attribute:"instanceLineWidths",accessor:"getLineWidth",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},pixelOffsets:{attribute:"instancePixelOffset",accessor:"getPixelOffset",semantic:"vector",size:2,prop:!1}};function w(e){return Object.keys((0,m.S)(e,C)).length>0}class _ extends x.h{constructor(e){super(e,C,"Scatterplot",!0)}}let b=e=>e.position,P={radiusUnits:"meters",radiusScale:{type:"number",min:0,value:1},radiusMinPixels:{type:"number",min:0,value:0},radiusMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},lineWidthUnits:"meters",lineWidthScale:{type:"number",min:0,value:1},lineWidthMinPixels:{type:"number",min:0,value:0},lineWidthMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},stroked:!1,filled:!0,billboard:!1,antialiasing:!0,getPosition:{type:"accessor",arrow:!0,arrowWithExtensions:"row",constantTypes:["array"],value:b},getRadius:{type:"accessor",arrow:!0,arrowWithExtensions:"row",value:1},getFillColor:{type:"accessor",arrow:!0,arrowWithExtensions:"row-color",value:v},getLineColor:{type:"accessor",arrow:!0,arrowWithExtensions:"row-color",value:v},getLineWidth:{type:"accessor",arrow:!0,arrowWithExtensions:"row",value:1},getPixelOffset:{type:"accessor",value:[0,0]},positions:{type:"object",value:null,optional:!0},radii:{type:"object",value:null,optional:!0},fillColors:{type:"object",value:null,optional:!0},lineColors:{type:"object",value:null,optional:!0},lineWidths:{type:"object",value:null,optional:!0},strokeWidth:{deprecatedFor:"getLineWidth"},outline:{deprecatedFor:"stroked"},getColor:{deprecatedFor:["getFillColor","getLineColor"]}};class L extends o.A{getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}_getAttributeManager(){return w(this.props)?null:super._getAttributeManager()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e),this.state.geometry?.destroy()}getShaders(){let e=!!this.props.data?.attributes?.rowIndexes;return super.getShaders({vs:p,fs:h,source:function(e,t=!1){return(t?y.replace("@location(0) positions: vec3<f32>,","").replace("  var varyings: Varyings;",`  var varyings: Varyings;
  let quadPositions = array<vec3<f32>, 4>(vec3<f32>(-1.0, -1.0, 0.0), vec3<f32>(1.0, -1.0, 0.0), vec3<f32>(-1.0, 1.0, 0.0), vec3<f32>(1.0, 1.0, 0.0));
  let quadPosition = quadPositions[attributes.vertexIndex];`).replaceAll("attributes.positions","quadPosition"):y).replace("PICKING_COLOR_ATTRIBUTE",e?"@location(8) rowIndexes: u32,":"").replace("PICKING_COLOR_VALUE",e?"picking_getPickingColorFromIndex(attributes.rowIndexes)":"picking_getPickingColorFromIndex(attributes.instanceIndex + scatterplot.rowIndexOffset)")}(e,"webgpu"===this.context.device.type&&w(this.props)),defines:e?{USE_ROW_INDEXES:!0}:{},modules:[n.A,r.A,s.Ay,g]})}initializeState(){if(w(this.props)){if(this.props.extensions.length)throw Error("Scatterplot Arrow columns do not support extensions");return}this.initializeAccessorAttributes()}initializeAccessorAttributes(){let e=this.props.data?.attributes?.rowIndexes?{rowIndexes:{size:1,type:"uint32",noAlloc:!0}}:{};this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),transition:!0,accessor:"getPosition",...this.usePositionTransforms()},instanceRadius:{size:1,transition:!0,accessor:"getRadius",defaultValue:1,bufferGroup:"scatterplot-instance-data"},instanceFillColors:{size:this.props.colorFormat.length,transition:!0,type:"unorm8",accessor:"getFillColor",semanticType:"color",defaultValue:v,bufferGroup:"scatterplot-instance-data"},instanceLineColors:{size:this.props.colorFormat.length,transition:!0,type:"unorm8",accessor:"getLineColor",semanticType:"color",defaultValue:v,bufferGroup:"scatterplot-instance-data"},instanceLineWidths:{size:1,transition:!0,accessor:"getLineWidth",defaultValue:1,bufferGroup:"scatterplot-instance-data"},instancePixelOffset:{size:2,transition:!0,accessor:"getPixelOffset",bufferGroup:"scatterplot-instance-data"},...e})}updateState(e){w(this.props)?this.updateColumnState(e):(this.restoreAccessorState(),super.updateState(e),e.changeFlags.extensionsChanged&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll()))}restoreAccessorState(){if(this.state.columns){for(let e of(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.props.extensions))e.initializeState.call(this,this.context,e);this.state.model?.destroy(),this.state.model=this._getModel()}}updateColumnState(e){if(this.props.extensions.length)throw Error("Scatterplot Arrow columns do not support extensions");let t=!this.state.columns;if(t){if(e.changeFlags.extensionsChanged)for(let t of e.oldProps.extensions??[])t.finalizeState.call(this,this.context,t);this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new _(this.context.device)}(t||e.changeFlags.extensionsChanged||!!e.props.data?.attributes?.rowIndexes!=!!e.oldProps.data?.attributes?.rowIndexes)&&(this.state.model?.destroy(),this.state.model=this._getModel()),this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===b}})}draw({uniforms:e}){let{radiusUnits:t,radiusScale:i,radiusMinPixels:o,radiusMaxPixels:n,stroked:r,filled:s,billboard:l,antialiasing:c,lineWidthUnits:f,lineWidthScale:d,lineWidthMinPixels:u,lineWidthMaxPixels:g}=this.props,p={stroked:r,filled:s,billboard:l,antialiasing:c,radiusUnits:a.p5[t],radiusScale:i,radiusMinPixels:o,radiusMaxPixels:n,lineWidthUnits:a.p5[f],lineWidthScale:d,lineWidthMinPixels:u,lineWidthMaxPixels:g,rowIndexOffset:0},h=this.state.model;!h||this.state.columns&&!!this.props.data?.attributes?.rowIndexes!==this.state.columns.hasRowIndexes||(h.shaderInputs.setProps({scatterplot:p}),this.state.columns?this.state.columns.draw(h,this.context.renderPass,e=>{h.setInstanceCount(Math.min(h.instanceCount,Math.max(0,this.getNumInstances()-e))),h.shaderInputs.setProps({scatterplot:{rowIndexOffset:e}})}):h.draw(this.context.renderPass))}_getModel(){this.state.geometry?.destroy(),this.state.geometry=void 0;let e=new c.V2({topology:"triangle-strip",attributes:{positions:{size:3,value:new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0])}}}),t={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts(!!this.props.data?.attributes?.rowIndexes)??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};if(this.state.columns){if("webgpu"===this.context.device.type)return new f.X(this.context.device,{...t,topology:"triangle-strip",vertexCount:4,inferDrawCount:"instance"});let i=(0,d.M)(this.context.device,e);return this.state.geometry=i,new f.X(this.context.device,{...t,geometry:i,inferDrawCount:"instance"})}return new l.A(this.context.device,{...t,geometry:e,enforceMatchingVectorLengths:!1,inferDrawCount:"no"})}}L.defaultProps=P,L.layerName="ScatterplotLayer";let z=L},941661(e,t,i){i.d(t,{$q:()=>h,A4:()=>c,Dt:()=>l,S8:()=>u});var o=i(355230),n=i(478009);let r="clockwise",s="counter-clockwise",a={isClosed:!0};function l(e){return"positions"in e?e.positions:e}function c(e){return"holeIndices"in e?e.holeIndices:null}function f(e,t,i,o,r){let s,l,c=t,f=i.length;for(let t=0;t<f;t++)for(let n=0;n<o;n++)e[c++]=i[t][n]||0;if(s=i[0],l=i[i.length-1],s[0]!==l[0]||s[1]!==l[1]||s[2]!==l[2])for(let t=0;t<o;t++)e[c++]=i[0][t]||0;return a.start=t,a.end=c,a.size=o,(0,n.UD)(e,r,a),c}function d(e,t,i,o,r=0,s,l){let c=(s=s||i.length)-r;if(c<=0)return t;let f=t;for(let t=0;t<c;t++)e[f++]=i[r+t];if(!function(e,t,i,o){for(let n=0;n<t;n++)if(e[i+n]!==e[o-t+n])return!1;return!0}(i,o,r,s))for(let t=0;t<o;t++)e[f++]=i[r+t];return a.start=t,a.end=f,a.size=o,(0,n.UD)(e,l,a),f}function u(e,t){var i,o=e;if(!Array.isArray(o=o&&o.positions||o)&&!ArrayBuffer.isView(o))throw Error("invalid polygon");let n=[],a=[];if("positions"in e){let{positions:i,holeIndices:o}=e;if(o){let e=0;for(let l=0;l<=o.length;l++)e=d(n,e,i,t,o[l-1],o[l],0===l?r:s),a.push(e);return a.pop(),{positions:n,holeIndices:a}}e=i}if(!Array.isArray(e[0]))return d(n,0,e,t,0,n.length,r),n;if(!((i=e).length>=1&&i[0].length>=2&&Number.isFinite(i[0][0]))){let i=0;for(let[o,l]of e.entries())i=f(n,i,l,t,0===o?r:s),a.push(i);return a.pop(),{positions:n,holeIndices:a}}return f(n,0,e,t,r),n}function g(e,t,i){let o=e.length/3,n=0;for(let r=0;r<o;r++){let s=(r+1)%o;n+=e[3*r+t]*e[3*s+i],n-=e[3*s+t]*e[3*r+i]}return Math.abs(n/2)}function p(e,t,i,o){let n=e.length/3;for(let r=0;r<n;r++){let n=3*r,s=e[n+0],a=e[n+1],l=e[n+2];e[n+t]=s,e[n+i]=a,e[n+o]=l}}function h(e,t,i,n,r){let s=c(e);s&&(s=s.map(e=>e/t));let a=l(e),f=n&&(3===t||r),d=t;if(f&&2===t){let e=[];for(let t=0;t<a.length;t+=2)e.push(a[t],a[t+1],0);a=e,d=3}if(i){let e=a.length;a=a.slice();let t=[];for(let o=0;o<e;o+=d){t[0]=a[o],t[1]=a[o+1],f&&(t[2]=a[o+2]??0);let e=i(t);a[o]=e[0],a[o+1]=e[1],f&&(a[o+2]=e[2])}}let u=r?a.slice():null;if(f){let e=g(a,0,1),t=g(a,0,2),o=g(a,1,2);if(!e&&!t&&!o)return[];e>t&&e>o||(t>o?(i||(a=a.slice()),p(a,0,2,1)):(i||(a=a.slice()),p(a,2,0,1)))}let h=o(a,s,d);if(u)for(let e=0;e<h.length;e+=3){let t=h[e]*d,i=h[e+1]*d,o=h[e+2]*d;u[t]*(u[i+1]*u[o+2]-u[i+2]*u[o+1])+u[t+1]*(u[i+2]*u[o]-u[i]*u[o+2])+u[t+2]*(u[i]*u[o+1]-u[i+1]*u[o])<0&&([h[e+1],h[e+2]]=[h[e+2],h[e+1]])}return h}},563744(e,t,i){i.d(t,{A:()=>k});var o=i(666260),n=i(284175),r=i(846487),s=i(487238),a=i(119754),l=i(907914),c=i(188599),f=i(25337),d=i(941661),u=i(544941),g=i(478009),p=i(212116),h=i(265441),y=i(940961);class m extends u.A{constructor(e){let{fp64:t,IndexType:i=Uint32Array}=e;super({...e,attributes:{positions:{size:3,type:t?Float64Array:Float32Array},vertexValid:{type:Uint16Array,size:1},indices:{type:i,size:1}}})}get(e){let{attributes:t}=this;return"indices"===e?t.indices&&t.indices.subarray(0,this.vertexCount):t[e]}updateGeometry(e){super.updateGeometry(e);let t=this.buffers.indices;if(t)this.vertexCount=(t.value||t).length;else if(this.data&&!this.geometryAccessor)throw Error("missing indices buffer")}prepareGeometry(e){return this.preparePolygon(e,this.inputPositionSize)}normalizeGeometry(e){if(!this.opts.transform)return this.preparePolygon(e,this.positionSize);if(!this.normalize)return e;if(x(e)){for(let t of e){let{positions:e,holeIndices:i,edgeTypes:o}=t,n=[...i||[],e.length],r=0;for(let t=0;t<n.length;t++){let i=n[t];if((0,g.UD)(e,0===t?"clockwise":"counter-clockwise",{start:r,end:i,size:this.positionSize,isClosed:!0})&&o){let e=r/this.positionSize,t=i/this.positionSize-1,n=o.slice(e,t).reverse();for(let t=0;t<n.length;t++)o[e+t]=n[t]}r=i}}return e}return d.S8(e,this.positionSize)}preparePolygon(e,t){if(this.normalize){let i=d.S8(e,t);if(this.opts.resolution){let e=(0,p.w)(d.Dt(i),d.A4(i),{size:t,gridResolution:this.opts.resolution,edgeTypes:!0});return this.refinePolygons(e,t)}if(this.opts.wrapLongitude){let e=(0,h.E)(d.Dt(i),d.A4(i),{size:t,maxLatitude:86,edgeTypes:!0});return this.refinePolygons(e,t)}return this.opts.projectionTolerance?this.refinePolygons([i],t):i}return e}refinePolygons(e,t){let{projectionTolerance:i,projectionToleranceScale:o,transform:n}=this.opts;if(!i)return e;if(!n)throw Error("Projection refinement requires preprojected polygons");let r=o||[1,1,1];return e.map(e=>{let o=d.Dt(e),s=d.A4(e),a=e.edgeTypes,l=[],c=[],f=[],u=0;for(let e of[...s||[],o.length]){u&&c.push(l.length);let s=Array.from(o.slice(u,e));s.length&&s.slice(0,t).some((e,i)=>e!==s[s.length-t+i])&&s.push(...s.slice(0,t));let d=(0,y.A)(s,{size:t,targetSize:3,transform:e=>n(Array.from(e)).map((e,t)=>e*r[t]),tolerance:i});for(let e of d.sourcePositions)l.push(e);for(let e=0;e<d.segmentIndices.length;e++){let i=u/t+(d.segmentIndices[e]+ +(1===d.segmentFractions[e]));f.push(a?a[i]:1)}f[f.length-1]=0,u=e}return{positions:l,holeIndices:c,edgeTypes:f}})}getGeometrySize(e){if(x(e)){let t=0;for(let i of e)t+=this.getGeometrySize(i);return t}return d.Dt(e).length/this.positionSize}getGeometryFromBuffer(e){return this.normalize||this.opts.transform||!this.buffers.indices?super.getGeometryFromBuffer(e):null}updateGeometryAttributes(e,t){if(e&&x(e))for(let i of e){let e=this.getGeometrySize(i);t.geometrySize=e,this.updateGeometryAttributes(i,t),t.vertexStart+=e,t.indexStart=this.indexStarts[t.geometryIndex+1]}else this._updateIndices(e,t),this._updatePositions(e,t),this._updateVertexValid(e,t)}_updateIndices(e,{geometryIndex:t,vertexStart:i,indexStart:o}){let{attributes:n,indexStarts:r,typedArrayManager:s}=this,a=n.indices;if(!a||!e)return;let l=o,c=d.$q(e,this.positionSize,this.opts.preproject,this.opts.full3d,this.opts.geocentric);a=s.allocate(a,o+c.length,{copy:!0});for(let e=0;e<c.length;e++)a[l++]=c[e]+i;r[t+1]=o+c.length,n.indices=a}_updatePositions(e,{vertexStart:t,geometrySize:i}){let{attributes:{positions:o},positionSize:n}=this;if(!o||!e)return;let r=d.Dt(e);for(let e=t,s=0;s<i;e++,s++){let t=r[s*n],i=r[s*n+1],a=n>2?r[s*n+2]:0;o[3*e]=t,o[3*e+1]=i,o[3*e+2]=a}}_updateVertexValid(e,{vertexStart:t,geometrySize:i}){let{positionSize:o}=this,n=this.attributes.vertexValid,r=e&&d.A4(e);if(e&&e.edgeTypes?n.set(e.edgeTypes,t):n.fill(1,t,t+i),r)for(let e=0;e<r.length;e++)n[t+r[e]/o-1]=0;n[t+i-1]=0}}function x(e){return Array.isArray(e)&&e.length>0&&!Number.isFinite(e[0])}let v=`\
layout(std140) uniform solidPolygonUniforms {
  bool extruded;
  bool isWireframe;
  float elevationScale;
} solidPolygon;
`,C={name:"solidPolygon",source:`\
struct SolidPolygonUniforms {
  extruded: f32,
  isWireframe: f32,
  elevationScale: f32,
};

@group(0) @binding(auto) var<uniform> solidPolygon: SolidPolygonUniforms;
`,vs:v,fs:v,uniformTypes:{extruded:"f32",isWireframe:"f32",elevationScale:"f32"}},w=`\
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
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
if (solidPolygon.extruded) {
#ifdef IS_SIDE_VERTEX
normal = project_offset_normal(normal);
#else
normal = project_normal(normal);
#endif
geometry.normal = normal;
vec3 lightColor = lighting_getLightColor(colors.rgb, project.cameraPosition, geometry.position.xyz, geometry.normal);
vColor = vec4(lightColor, colors.a * layer.opacity);
} else {
vColor = vec4(colors.rgb, colors.a * layer.opacity);
}
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,_=`\
#version 300 es
#define SHADER_NAME solid-polygon-layer-vertex-shader
in vec3 vertexPositions;
in vec3 vertexPositions64Low;
in float elevations;
${w}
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
${w}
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
`,P=`\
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
  if (solidPolygon.extruded > 0.5) {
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
`}function z(){return`\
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
    return vec4<f32>(inp.pickingColor, 1.0);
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
`}var I=i(206053);let S=[0,0,0,255],O={enter:(e,t)=>t.length?t.subarray(t.length-e.length):e};class A extends o.A{getShaders(e){var t;let i=this.props._normalize||"CCW"!==this.props._windingOrder?1:0;return super.getShaders({vs:"top"===e?_:b,fs:P,source:(t=!!i,"top"===e?`\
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
  if (solidPolygon.extruded > 0.5) {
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
    solidPolygon.isWireframe > 0.5
  );
  outp.vColor = apply_polygon_color(colors, normal, geometry.position);
  outp.pickingColor = geometry.pickingColor;


  DECKGL_FILTER_GL_POSITION(&outp.position, geometry);

  return outp;
}

${z()}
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
  if (solidPolygon.extruded > 0.5) {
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
    solidPolygon.isWireframe > 0.5
  );
  outp.vColor = apply_polygon_color(colors, normal, geometry.position);
  outp.pickingColor = geometry.pickingColor;


  DECKGL_FILTER_GL_POSITION(&outp.position, geometry);

  return outp;
}

${z()}
`),defines:{RING_WINDING_ORDER_CW:i},modules:[n.A,r.A,s.J,a.Ay,C]})}get wrapLongitude(){return!1}getBounds(){return this.getAttributeManager()?.getBounds(["vertexPositions"])}initializeState(){this.setState({numInstances:0,polygonTesselator:new m({fp64:this.use64bitPositions(),IndexType:Uint32Array})});let e=this.getAttributeManager(),t="webgpu"===this.context.device.type;e.add({indices:{size:1,isIndexed:!0,update:this.calculateIndices,noAlloc:!0},vertexPositions:{...this.usePositionTransforms(),size:3,type:"float64",stepMode:"dynamic",fp64:this.use64bitPositions(),transition:O,accessor:"getPolygon",update:this.calculatePositions,noAlloc:!0,shaderAttributes:{nextVertexPositions:{vertexOffset:1}}},[t?"vertexValid":"instanceVertexValid"]:{size:1,type:t?"float32":"uint16",stepMode:"instance",update:this.calculateVertexValid,noAlloc:!0},elevations:{transform:null,size:1,stepMode:"dynamic",transition:O,accessor:"getElevation",bufferGroup:"solid-polygon-instance-data"},fillColors:{transform:null,size:this.props.colorFormat.length,type:"unorm8",stepMode:"dynamic",transition:O,accessor:"getFillColor",semanticType:"color",defaultValue:S,bufferGroup:"solid-polygon-instance-data"},lineColors:{transform:null,size:this.props.colorFormat.length,type:"unorm8",stepMode:"dynamic",transition:O,accessor:"getLineColor",semanticType:"color",defaultValue:S,bufferGroup:"solid-polygon-instance-data"},rowIndexes:{size:1,type:"uint32",stepMode:"dynamic",accessor:(e,{index:t})=>e&&e.__source?e.__source.index:t,bufferGroup:"solid-polygon-instance-data"}})}getPickingInfo(e){let t=super.getPickingInfo(e),{index:i}=t,o=this.props.data;return o[0]&&o[0].__source&&(t.object=o.find(e=>e.__source.index===i)),t}disablePickingIndex(e){let t=this.props.data;if(t[0]&&t[0].__source)for(let i=0;i<t.length;i++)t[i].__source.index===e&&this._disablePickingIndex(i);else super.disablePickingIndex(e)}draw({uniforms:e}){let{extruded:t,filled:i,wireframe:o,elevationScale:n}=this.props,{topModel:r,sideModel:s,wireframeModel:a,polygonTesselator:l}=this.state,c={extruded:!!t,elevationScale:n,isWireframe:!1};a&&o&&(a.setInstanceCount(l.instanceCount-1),a.shaderInputs.setProps({solidPolygon:{...c,isWireframe:!0}}),a.draw(this.context.renderPass)),s&&i&&(s.setInstanceCount(l.instanceCount-1),s.shaderInputs.setProps({solidPolygon:c}),s.draw(this.context.renderPass)),r&&i&&(r.setVertexCount(l.vertexCount),r.shaderInputs.setProps({solidPolygon:c}),r.draw(this.context.renderPass))}updateState(e){super.updateState(e),this.updateGeometry(e);let{props:t,oldProps:i,changeFlags:o}=e,n=this.getAttributeManager(),r=n.attributes;r.elevations.settings.transform=t._projectionTolerance?M:null,r.fillColors.settings.transform=t._projectionTolerance?E:null,r.lineColors.settings.transform=t._projectionTolerance?E:null,(o.extensionsChanged||t.filled!==i.filled||t.extruded!==i.extruded)&&(this.state.models?.forEach(e=>e.destroy()),this.setState(this._getModels()),n.invalidateAll())}updateGeometry({props:e,oldProps:t,changeFlags:i}){let{viewport:o}=this.context,n=this.getSubdivisionStep(),r=!!(this.state.packedCrs&&o.crs?.coordinateFrame==="geocentric"),s=i.projectionChanged||this.state.subdivisionStep!==n||o.isGeospatial&&(!(0,l.b)(e.modelMatrix,t.modelMatrix,1)||!(0,l.b)(e.coordinateOrigin,t.coordinateOrigin,1)),a=e._projectionTolerance!==t._projectionTolerance||e._projectionTolerance>0&&e._normalize!==t._normalize;if(a||i.dataChanged||s||i.updateTriggersChanged&&(i.updateTriggersChanged.all||i.updateTriggersChanged.getPolygon)){let{polygonTesselator:t}=this.state,l=e.data.attributes||{},c=(0,I.A)(this.state.packedCrs);if(e._projectionTolerance&&(!c||!this.usePositionTransforms().transform||!e._normalize||l.getPolygon&&!ArrayBuffer.isView(l.getPolygon.value??l.getPolygon)||Object.keys(l).some(e=>"getPolygon"!==e)))throw Error("Projection refinement requires linear target units, normalized polygons and per-object attributes");t.updateGeometry({data:e.data,normalize:e._normalize,geometryBuffer:l.getPolygon,buffers:l,getGeometry:e.getPolygon,transform:this.usePositionTransforms().transform?.bind(this),preproject:this.state.packedCrs?e=>this.state.preproject?o.projectPosition(e,{sourceCrs:this.state.packedCrs}):this.projectPosition(e,{viewport:o,autoOffset:!1}):void 0,positionFormat:e.positionFormat,wrapLongitude:e.wrapLongitude&&!this.state.preproject&&this.state.sourceCrs?.signature==="WGS84",resolution:n,projectionTolerance:e._projectionTolerance,projectionToleranceScale:c??void 0,fp64:this.use64bitPositions(),dataChanged:s||a?void 0:i.dataChanged,full3d:e._full3d||r,geocentric:r}),this.setState({subdivisionStep:n,numInstances:t.instanceCount,startIndices:t.vertexStarts}),(!i.dataChanged||s||a)&&this.getAttributeManager().invalidateAll()}}_getModels(){let e,t,i,{id:o,filled:n,extruded:r}=this.props;if(n){let t=this.getShaders("top");t.defines={...t.defines,NON_INSTANCED_MODEL:1};let i=this.getAttributeManager().getBufferLayouts({isInstanced:!1});"webgpu"===this.context.device.type&&(i=i.filter(e=>"indices"!==e.name&&"vertexValid"!==e.name&&"instanceVertexValid"!==e.name&&"nextVertexPositions"!==e.name)),e=new c.A(this.context.device,{...t,id:`${o}-top`,topology:"triangle-list",bufferLayout:i,isIndexed:!0,isInstanced:!1,userData:{excludeAttributes:{vertexValid:!0,instanceVertexValid:!0,nextVertexPositions:!0}}})}if(r){let e=this.getAttributeManager().getBufferLayouts({isInstanced:!0});"webgpu"===this.context.device.type&&(e=e.filter(e=>"indices"!==e.name)),t=new c.A(this.context.device,{...this.getShaders("side"),id:`${o}-side`,bufferLayout:e,geometry:new f.V2({topology:"triangle-strip",attributes:{positions:{size:2,value:new Float32Array([1,0,0,0,1,1,0,1])}}}),isInstanced:!0,userData:{excludeAttributes:{indices:!0}}}),i=new c.A(this.context.device,{...this.getShaders("side"),id:`${o}-wireframe`,bufferLayout:e,geometry:new f.V2({topology:"line-strip",attributes:{positions:{size:2,value:new Float32Array([1,0,0,0,0,1,1,1])}}}),isInstanced:!0,userData:{excludeAttributes:{indices:!0}}})}return{models:[t,i,e].filter(Boolean),topModel:e,sideModel:t,wireframeModel:i}}calculateIndices(e){let{polygonTesselator:t}=this.state;e.startIndices=t.indexStarts,e.value=t.get("indices")}calculatePositions(e){let{polygonTesselator:t}=this.state;e.startIndices=t.vertexStarts,e.value=t.get("positions")}calculateVertexValid(e){let t=this.props.data.attributes?.instanceVertexValid?.value,i="webgpu"===this.context.device.type&&t?t:this.state.polygonTesselator.get("vertexValid");e.value="webgpu"===this.context.device.type&&i?Float32Array.from(i):i}}A.defaultProps={filled:!0,extruded:!1,wireframe:!1,_normalize:!0,_windingOrder:"CW",_full3d:!1,_projectionTolerance:{type:"number",value:0,min:0},elevationScale:{type:"number",min:0,value:1},getPolygon:{type:"accessor",arrow:"row",value:e=>e.polygon},getElevation:{type:"accessor",arrow:"row",value:1e3},getFillColor:{type:"accessor",arrow:"row-color",value:S},getLineColor:{type:"accessor",arrow:"row-color",value:S},material:!0},A.layerName="SolidPolygonLayer";let k=A;function M(e){if(this.props._projectionTolerance&&"number"!=typeof e)throw Error("Projection refinement requires per-object elevations");return e}function E(e){if(this.props._projectionTolerance&&("object"==typeof e?.[0]||e?.length>4))throw Error("Projection refinement requires per-object colors");return this.props._projectionTolerance&&"RGB"===this.props.colorFormat&&e?.length===4?e.slice(0,3):e}},475027(e,t,i){i.d(t,{A:()=>p});var o=i(603459),n=i(953439),r=i(434353),s=i(586982);let a=`\
layout(std140) uniform sdfUniforms {
  float gamma;
  bool enabled;
  float buffer;
  float outlineBuffer;
  vec4 outlineColor;
} sdf;
`,l={name:"sdf",vs:a,fs:a,uniformTypes:{gamma:"f32",enabled:"f32",buffer:"f32",outlineBuffer:"f32",outlineColor:"vec4<f32>"}};var c=i(920157);let f=`\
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
`,d=`\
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
  flipY: f32
};

struct SdfUniforms {
  gamma: f32,
  enabled: f32,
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
    if (text.flipY > 0.5) {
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

  if (text.flipY > 0.5) {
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

  if (sdf.enabled > 0.5) {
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
    return vec4<f32>(inp.pickingColor, 1.0);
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
`}();class g extends s.A{getShaders(){let e=super.getShaders();return{...e,modules:[...e.modules,c.Z,l],vs:f,fs:d,source:u}}initializeState(){super.initializeState();let e=this.getAttributeManager();e.attributes.instanceIconDefs.settings.update=this.calculateInstanceIconDefs,e.addInstanced({rowIndexes:{type:"uint32",size:1,bufferGroup:"icon-instance-data",accessor:(e,{index:t})=>t},instanceClipRect:{size:4,bufferGroup:"icon-instance-data",accessor:"getContentBox",defaultValue:[0,0,-1,-1]}})}updateState(e){super.updateState(e);let{props:t,oldProps:i,changeFlags:n}=e,{outlineColor:s,outlineColorUseByteColors:a}=t;if(n.extensionsChanged){this.state.fillModel?.destroy();let e="webgpu"===this.context.device.type?this._getModel(`${this.props.id}-fill`):void 0;this.setState({fillModel:e,models:e?[this.state.model,e]:[this.state.model]})}n.updateTriggersChanged&&(n.updateTriggersChanged.getIcon||n.updateTriggersChanged.getIconOffsets)&&this.getAttributeManager().invalidate("instanceIconDefs"),(s!==i.outlineColor||a!==i.outlineColorUseByteColors)&&this.setState({outlineColor:(0,r.jI)(s,a)}),!t.sdf&&t.outlineWidth&&o.A.warn(`${this.id}: fontSettings.sdf is required to render outline`)()}draw(e){let{sdf:t,smoothing:i,fontSize:o,outlineWidth:n,contentCutoffPixels:r,contentAlignHorizontal:s,contentAlignVertical:a}=this.props,{outlineColor:l}=this.state,c=n?Math.max(i,.75*(1-n)):-1,f=this.state.model,d={buffer:.75,outlineBuffer:c,gamma:i,enabled:!!t,outlineColor:l},u={contentCutoffPixels:r,contentAlignHorizontal:s,contentAlignVertical:a,fontSize:o,viewport:this.context.viewport};if(f.shaderInputs.setProps({sdf:d,text:u}),super.draw(e),t&&n){let{iconManager:e}=this.state;if(e.getTexture()){let e=this.state.fillModel||f;e.shaderInputs.setProps({sdf:{...d,outlineBuffer:.75},text:u}),this._drawModel(e)}}}calculateInstanceIconDefs(e,{startRow:t,endRow:i}){let{data:o,getIcon:r,getIconOffsets:s}=this.props,a=e.getVertexOffset(t),l=e.value,{iterable:c,objectInfo:f}=(0,n.X)(o,t,i);for(let t of c){f.index++;let i=r(t,f),o=s(t,f);if(i){let t=0;for(let n of Array.from(i)){let i=super.getInstanceIconDef(n);i[0]=o[2*t],i[1]+=o[2*t+1],i[6]=1,l.set(i,a),a+=e.size,t++}}}}}g.defaultProps={getIconOffsets:{type:"accessor",value:e=>e.offsets},getContentBox:{type:"accessor",value:[0,0,-1,-1]},fontSize:1,alphaCutoff:.001,smoothing:.1,outlineWidth:0,outlineColor:{type:"color",value:[0,0,0,255]},outlineColorUseByteColors:!0,contentCutoffPixels:{type:"array",value:[0,0]},contentAlignHorizontal:"none",contentAlignVertical:"none"},g.layerName="MultiIconLayer";let p=g},601592(e,t,i){i.d(t,{A:()=>x});var o=i(666260),n=i(284175),r=i(846487),s=i(119754),a=i(609350),l=i(188599),c=i(25337);let f=`\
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
`,d={name:"textBackground",source:`\
struct TextBackgroundUniforms {
  billboard: f32,
  sizeScale: f32,
  sizeMinPixels: f32,
  sizeMaxPixels: f32,
  borderRadius: vec4<f32>,
  padding: vec4<f32>,
  sizeUnits: i32,
  stroked: f32,
};

@group(0) @binding(auto) var<uniform> textBackground: TextBackgroundUniforms;
`,vs:f,fs:f,uniformTypes:{billboard:"f32",sizeScale:"f32",sizeMinPixels:"f32",sizeMaxPixels:"f32",borderRadius:"vec4<f32>",padding:"vec4<f32>",sizeUnits:"i32",stroked:"f32"}};var u=i(920157);let g=`\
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
`,p=`\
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
  flipY: f32,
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
  if (text.flipY > 0.5) {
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

  if (textBackground.billboard > 0.5) {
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
    if (text.flipY > 0.5) {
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
    if (textBackground.stroked > 0.5) {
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
  } else if (textBackground.stroked > 0.5) {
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
    return vec4<f32>(varyings.pickingColor, 1.0);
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
`,y={billboard:!0,sizeScale:1,sizeUnits:"pixels",sizeMinPixels:0,sizeMaxPixels:Number.MAX_SAFE_INTEGER,fontSize:1,borderRadius:{type:"object",value:0},padding:{type:"array",value:[0,0,0,0]},getPosition:{type:"accessor",value:e=>e.position},getSize:{type:"accessor",value:1},getAngle:{type:"accessor",value:0},getPixelOffset:{type:"accessor",value:[0,0]},getBoundingRect:{type:"accessor",value:[0,0,0,0]},getClipRect:{type:"accessor",value:[0,0,-1,-1]},getFillColor:{type:"accessor",value:[0,0,0,255]},getLineColor:{type:"accessor",value:[0,0,0,255]},getLineWidth:{type:"accessor",value:1}};class m extends o.A{getShaders(){return super.getShaders({vs:g,fs:p,source:h,modules:[n.A,r.A,s.Ay,d,u.Z]})}initializeState(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceSizes:{size:1,transition:!0,bufferGroup:"text-background-instance-data",accessor:"getSize",defaultValue:1},instanceAngles:{size:1,transition:!0,bufferGroup:"text-background-instance-data",accessor:"getAngle"},instanceRects:{size:4,bufferGroup:"text-background-instance-data",accessor:"getBoundingRect"},instanceClipRect:{size:4,bufferGroup:"text-background-instance-data",accessor:"getClipRect",defaultValue:[0,0,-1,-1]},instancePixelOffsets:{size:2,transition:!0,bufferGroup:"text-background-instance-data",accessor:"getPixelOffset"},instanceFillColors:{size:4,transition:!0,type:"unorm8",accessor:"getFillColor",defaultValue:[0,0,0,255]},instanceLineColors:{size:4,transition:!0,type:"unorm8",accessor:"getLineColor",defaultValue:[0,0,0,255]},instanceLineWidths:{size:1,transition:!0,bufferGroup:"text-background-instance-data",accessor:"getLineWidth",defaultValue:1}})}updateState(e){super.updateState(e);let{changeFlags:t}=e;t.extensionsChanged&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll())}draw({uniforms:e}){let{billboard:t,sizeScale:i,sizeUnits:o,sizeMinPixels:n,sizeMaxPixels:r,getLineWidth:s,fontSize:l}=this.props,{padding:c,borderRadius:f}=this.props;c.length<4&&(c=[c[0],c[1],c[0],c[1]]),Array.isArray(f)||(f=[f,f,f,f]);let d=this.state.model,u={billboard:t,stroked:!!s,borderRadius:f,padding:c,sizeUnits:a.p5[o],sizeScale:i,sizeMinPixels:n,sizeMaxPixels:r},g={fontSize:l,viewport:this.context.viewport};d.shaderInputs.setProps({textBackground:u,text:g}),d.draw(this.context.renderPass)}_getModel(){return new l.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:new c.V2({topology:"triangle-strip",vertexCount:4,attributes:{positions:{size:2,value:new Float32Array([0,1,1,1,0,0,1,0])}}}),isInstanced:!0})}}m.defaultProps=y,m.layerName="TextBackgroundLayer";let x=m},70998(e,t,i){i.d(t,{A:()=>k});var o=i(434353),n=i(259452),r=i(603459),s=i(953439),a=i(475027);class l{cache=new Map;limit;constructor(e){this.limit=e}grow(e){this.limit=Math.max(this.limit,e)}get(e){let t=this.cache.get(e);if(void 0!==t)return this.cache.delete(e),this.cache.set(e,t),t}set(e,t){for(this.cache.has(e)&&this.cache.delete(e),this.cache.set(e,t);this.cache.size>this.limit;){let e=this.cache.keys().next().value;if(void 0===e)break;this.cache.delete(e)}}}let c={fontFamily:"Monaco, monospace",fontWeight:"normal",characterSet:function(){let e=[];for(let t=32;t<128;t++)e.push(String.fromCharCode(t));return e}(),fontSize:64,buffer:4},f=new l(3);function d(e){let{settings:t,cacheKey:i,renderSettings:o}=e;if(void 0===i)return u(e,new Set(t.characterSet));let n=function(e,t){let i=new Set("string"==typeof t?Array.from(t):t),o=f.get(e);if(!o)return i;for(let e in o.mapping)i.delete(e);return i}(i,t.characterSet),r=f.get(i);if(r&&0===n.size)return{...r,renderSettings:o};let s=u(e,n,r);return f.set(i,s),s}function u(e,t,i){let{settings:o,renderSettings:n,createRenderer:r}=e,{fontFamily:s,fontWeight:a,fontSize:l,buffer:c}=o,f=i?.pages[0];f||((f=function(){if("u">typeof OffscreenCanvas)return new OffscreenCanvas(1024,0);if("u"<typeof document)throw Error("Font atlas builders require OffscreenCanvas or a browser-like document");return document.createElement("canvas")}()).width=1024);let d=f.getContext("2d",{willReadFrequently:!0});if(!d)throw Error("Font atlas builders require a 2D canvas context");g(d,s,l,a);let u=e=>(function(e,t,i){if(void 0===i){let i=e.measureText("A");return i.fontBoundingBoxAscent?{advance:0,width:0,ascent:Math.ceil(i.fontBoundingBoxAscent),descent:Math.ceil(i.fontBoundingBoxDescent)}:{advance:0,width:0,ascent:.9*t,descent:.3*t}}let o=e.measureText(i);return o.actualBoundingBoxAscent?{advance:o.width,width:Math.ceil(o.actualBoundingBoxRight-o.actualBoundingBoxLeft),ascent:Math.ceil(o.actualBoundingBoxAscent),descent:Math.ceil(o.actualBoundingBoxDescent)}:{advance:o.width,width:o.width,ascent:.9*t,descent:.3*t}})(d,l,e),p=r?.(u),{mapping:h,canvasHeight:y,xOffset:m,yOffsetMin:x,yOffsetMax:v}=function({characterSet:e,measureText:t,buffer:i,maxCanvasWidth:o,mapping:n={},xOffset:r=0,yOffsetMin:s=0,yOffsetMax:a=0}){var l;let c=r,f=s,d=a;for(let r of e){if(n[r])continue;let{advance:e,width:s,ascent:a,descent:l}=t(r),u=a+l;c+s+2*i>o&&(c=0,f=d),n[r]={x:c+i,y:f+i,width:s,height:u,atlasPage:0,advance:e,anchorX:s/2,anchorY:a,layoutOffsetX:0,layoutOffsetY:-a},c+=s+2*i,d=Math.max(d,f+u+2*i)}return{mapping:n,xOffset:c,yOffsetMin:f,yOffsetMax:d,canvasHeight:Math.max(1,0===(l=d)?0:Math.pow(2,Math.ceil(Math.log2(l))))}}({measureText:e=>p?p.measure(e):u(e),buffer:c,characterSet:t,maxCanvasWidth:1024,...i&&{mapping:i.mapping,xOffset:i.xOffset,yOffsetMin:i.yOffsetMin,yOffsetMax:i.yOffsetMax}});if(f.height!==y){let e=f.height>0?d.getImageData(0,0,f.width,f.height):null;f.height=y,e&&d.putImageData(e,0,0)}g(d,s,l,a),function(e,t,i,o){if(!o){for(let o of t){let t=i[o];e.fillText(o,t.x,t.y+t.anchorY)}return}for(let n of t){let t=i[n],r=t.width,{data:s,left:a=0,top:l=0,layoutOffsetX:c}=o.draw(n),f=t.x-a,d=t.y-l,u=Math.max(0,Math.round(f)),g=Math.max(0,Math.round(d)),p=Math.min(s.width,e.canvas.width-u),h=Math.min(s.height,e.canvas.height-g);e.putImageData(s,u,g,0,0,p,h),t.x=u,t.y=g,t.width=p,t.height=h,t.anchorX+=p/2-a-r/2,t.anchorY+=l,t.layoutOffsetX=c??(t.layoutOffsetX??0)+u-f-a,t.layoutOffsetY=(t.layoutOffsetY??0)+g-d-l}}(d,t,h,p);let C=p?p.measure():u();return{baselineOffset:(C.ascent-C.descent)/2,lineHeight:l,xOffset:m,yOffsetMin:x,yOffsetMax:v,mapping:h,renderSettings:n,pages:[f],width:f.width,height:f.height}}function g(e,t,i,o){e.font=`${o} ${i}px ${t}`,e.fillStyle="#000",e.textBaseline="alphabetic",e.textAlign="left"}var p=i(658974);let h={cutoff:.25,radius:12,smoothing:.1};class y{constructor(e=5){this._cache={},this._order=[],this.limit=e}get(e){let t=this._cache[e];return t&&(this._deleteOrder(e),this._appendOrder(e)),t}set(e,t){this._cache[e]?this.delete(e):Object.keys(this._cache).length===this.limit&&this.delete(this._order[0]),this._cache[e]=t,this._appendOrder(e)}delete(e){this._cache[e]&&(delete this._cache[e],this._deleteOrder(e))}_deleteOrder(e){let t=this._order.indexOf(e);t>=0&&this._order.splice(t,1)}_appendOrder(e){this._order.push(e)}}let m={fontFamily:"Monaco, monospace",fontWeight:"normal",characterSet:function(){let e=[];for(let t=32;t<128;t++)e.push(String.fromCharCode(t));return e}(),fontSize:64,buffer:4,sdf:!1,cutoff:.25,radius:12,smoothing:.1},x=new y(3);class v{constructor(){this.props={...m}}get atlas(){return this._atlas}get mapping(){return this._atlas&&this._atlas.mapping}setProps(e={}){Object.assign(this.props,e),e._getFontRenderer&&(this._getFontRenderer=e._getFontRenderer),this._key=`${this._getFontRenderer?"custom ":""}${this._getKey()}`;let t=function(e,t){let i;i=new Set("string"==typeof t?Array.from(t):t);let o=x.get(e);if(!o)return i;for(let e in o.mapping)i.has(e)&&i.delete(e);return i}(this._key,this.props.characterSet),i=x.get(this._key);if(i&&0===t.size){this._atlas!==i&&(this._atlas=i);return}let o=this._generateFontAtlas(t,i);this._atlas=o,x.set(this._key,o)}_generateFontAtlas(e,t){let i={...this.props,characterSet:new Set([...Object.keys(t?.mapping??{}),...e])},o=this._getFontRenderer?d({settings:i,cacheKey:`deck.gl ${this._key}`,renderSettings:{mode:i.sdf?"sdf":"bitmap",threshold:i.cutoff,smoothing:i.smoothing},createRenderer:()=>this._getFontRenderer(this.props)}):i.sdf?function(e={}){let{cutoff:t,radius:i,smoothing:o}={...h,...e},n={...c,...e},r=Math.ceil(i*(1-t)),s=Math.floor((1024-n.fontSize)/5);n.buffer=Math.max(n.buffer,Math.min(r,s));let{fontFamily:a,fontWeight:l,fontSize:f,buffer:u}=n;return d({settings:n,cacheKey:`sdf ${a} ${l} ${f} ${u} ${i} ${t}`,renderSettings:{mode:"sdf",threshold:1-t,smoothing:Math.max(0,o)},createRenderer:e=>({measure:e,draw:function({fontSize:e,buffer:t,radius:i,cutoff:o,fontFamily:n,fontWeight:r}){let s=new p.A({fontSize:e,buffer:t,radius:i,cutoff:o,fontFamily:n,fontWeight:`${r}`});return e=>{let{data:i,width:o,height:n}=s.draw(e),r=new ImageData(o,n);for(let e=0;e<i.length;e++)r.data[4*e+3]=i[e];return{data:r,left:t,top:t}}}({fontFamily:a,fontWeight:l,fontSize:f,buffer:u,radius:i,cutoff:t})})})}(i):function(e={}){let t={...c,...e},{fontFamily:i,fontWeight:o,fontSize:n,buffer:r}=t;return d({settings:t,cacheKey:`bitmap ${i} ${o} ${n} ${r}`,renderSettings:{mode:"bitmap",threshold:0,smoothing:0}})}(i),{pages:n,...r}=o,s=n[0],a=document.createElement("canvas");a.width=s.width,a.height=s.height,a.getContext("2d").drawImage(s,0,0);let l=Object.fromEntries(Object.entries(o.mapping).map(([e,t])=>[e,{...t}]));return{...r,mapping:l,data:a,height:a.height}}_getKey(){let{fontFamily:e,fontWeight:t,fontSize:i,buffer:o,sdf:n,radius:r,cutoff:s}=this.props;return n?`${e} ${t} ${i} ${o} ${r} ${s}`:`${e} ${t} ${i} ${o}`}}let C=[];function w(e,t,i,o){let n=0;for(let r=t;r<i;r++){let t=e[r];n+=o[t]?.advance||0}return n}function _(e,t,i,o,n,r){let s=t,a=0;for(let l=t;l<i;l++){let t=w(e,l,l+1,n);a+t>o&&(s<l&&r.push(l),s=l,a=0),a+=t}return a}var b=i(601592);let P={start:1,middle:0,end:-1},L={top:1,center:0,bottom:-1};function z(e,t){return t?Array.isArray(e)?[!0,...e]:e&&"object"==typeof e?{...e,_normalizedColors:!0}:[!0,e]:e}let I=[255,255,255,255],S=[0,0,0,255],O={billboard:!0,sizeScale:1,sizeUnits:"pixels",sizeMinPixels:0,sizeMaxPixels:Number.MAX_SAFE_INTEGER,background:!1,getBackgroundColor:{type:"accessor",arrow:"row-color",value:I},getBorderColor:{type:"accessor",arrow:"row-color",value:S},getBorderWidth:{type:"accessor",arrow:"row",value:0},backgroundBorderRadius:{type:"object",value:0},backgroundPadding:{type:"array",value:[0,0,0,0]},characterSet:{type:"object",value:m.characterSet},fontFamily:m.fontFamily,fontWeight:m.fontWeight,lineHeight:1,outlineWidth:{type:"number",value:0,min:0},outlineColor:{type:"color",value:S},fontSettings:{type:"object",value:{},compare:1},wordBreak:"break-word",maxWidth:{type:"number",value:-1},contentCutoffPixels:{type:"array",value:[0,0]},contentAlignHorizontal:"none",contentAlignVertical:"none",getText:{type:"accessor",arrow:"row",value:e=>e.text},getPosition:{type:"accessor",arrow:"row",value:e=>e.position},getColor:{type:"accessor",arrow:"row-color",value:S},getSize:{type:"accessor",arrow:"row",value:32},getAngle:{type:"accessor",arrow:"row",value:0},getTextAnchor:{type:"accessor",arrow:"row",value:"middle"},getAlignmentBaseline:{type:"accessor",arrow:"row",value:"center"},getPixelOffset:{type:"accessor",arrow:"row",value:[0,0]},getContentBox:{type:"accessor",arrow:"row",value:[0,0,-1,-1]},backgroundColor:{deprecatedFor:["background","getBackgroundColor"]}};class A extends n.A{constructor(){super(...arguments),this.getBoundingRect=(e,t)=>{let{size:[i,o]}=this.transformParagraph(e,t),{getTextAnchor:n,getAlignmentBaseline:r}=this.props;return[(P["function"==typeof n?n(e,t):n]-1)*i/2,(L["function"==typeof r?r(e,t):r]-1)*o/2,i,o]},this.getIconOffsets=(e,t)=>{let{getTextAnchor:i,getAlignmentBaseline:o}=this.props,{x:n,y:r,rowWidth:s,size:[,a]}=this.transformParagraph(e,t),l=P["function"==typeof i?i(e,t):i],c=L["function"==typeof o?o(e,t):o],f=n.length,d=Array(2*f),u=0;for(let e=0;e<f;e++)d[u++]=(l-1)*s[e]/2+n[e],d[u++]=(c-1)*a/2+r[e];return d}}initializeState(){this.state={styleVersion:0,fontAtlasManager:new v},this.props.maxWidth>0&&r.A.once(1,"v8.9 breaking change: TextLayer maxWidth is now relative to text size")()}updateState(e){let{props:t,oldProps:i,changeFlags:o}=e;(o.dataChanged||o.updateTriggersChanged&&(o.updateTriggersChanged.all||o.updateTriggersChanged.getText))&&this._updateText(),(this._updateFontAtlas()||t.lineHeight!==i.lineHeight||t.wordBreak!==i.wordBreak||t.maxWidth!==i.maxWidth)&&this.setState({styleVersion:this.state.styleVersion+1})}getPickingInfo({info:e}){return e.object=e.index>=0?this.props.data[e.index]:null,e}_updateFontAtlas(){let{fontSettings:e,fontFamily:t,fontWeight:i,_getFontRenderer:o}=this.props,{fontAtlasManager:n,characterSet:r}=this.state,s={...e,characterSet:r,fontFamily:t,fontWeight:i,_getFontRenderer:o};if(!n.mapping)return n.setProps(s),!0;for(let e in s)if(s[e]!==n.props[e])return n.setProps(s),!0;return!1}_updateText(){let e,{data:t,characterSet:i}=this.props,o=t.attributes?.getText,n=this.props.getText,r=t.startIndices,a="auto"===i&&new Set;if(o&&r){let{texts:i,characterCount:s}=function({value:e,length:t,stride:i,offset:o,startIndices:n,characterSet:r}){let s=e.BYTES_PER_ELEMENT,a=i?i/s:1,l=o?o/s:0,c=n[t]||Math.ceil((e.length-l)/a),f=r&&new Set,d=Array(t),u=e;if(a>1||l>0){u=new e.constructor(c);for(let t=0;t<c;t++)u[t]=e[t*a+l]}for(let e=0;e<t;e++){let t=n[e],i=n[e+1]||c,o=u.subarray(t,i);d[e]=String.fromCodePoint.apply(null,o),f&&o.forEach(f.add,f)}if(f)for(let e of f)r.add(String.fromCodePoint(e));return{texts:d,characterCount:c}}({...ArrayBuffer.isView(o)?{value:o}:o,length:t.length,startIndices:r,characterSet:a});e=s,n=(e,{index:t})=>i[t]}else{let{iterable:i,objectInfo:o}=(0,s.X)(t);for(let t of(r=[0],e=0,i)){o.index++;let i=Array.from(n(t,o)||"");a&&i.forEach(a.add,a),e+=i.length,r.push(e)}}this.setState({getText:n,startIndices:r,numInstances:e,characterSet:a||i})}transformParagraph(e,t){let{fontAtlasManager:i}=this.state,o=i.mapping,{baselineOffset:n}=i.atlas,{fontSize:s}=i.props,a=this.state.getText,{wordBreak:l,lineHeight:c,maxWidth:f}=this.props;return function(e,t,i,o,n,s){let a=Array.from(e),l=a.length,c=Array(l),f=Array(l),d=Array(l),u=("break-word"===o||"break-all"===o)&&isFinite(n)&&n>0,g=[0,0],p=[0,0],h=0,y=t+i/2,m=0,x=0;for(let e=0;e<=l;e++){let t=a[e];if(("\n"===t||e===l)&&(x=e),x>m){let e=u?function(e,t,i,o,n=0,r){void 0===r&&(r=e.length);let s=[];return"break-all"===t?_(e,n,r,i,o,s):!function(e,t,i,o,n,r){let s=t,a=t,l=t,c=0;for(let f=t;f<i;f++)if(" "===e[f]?l=f+1:(" "===e[f+1]||f+1===i)&&(l=f+1),l>a){let t=w(e,a,l,n);c+t>o&&(s<a&&(r.push(a),s=a,c=0),t>o&&(t=_(e,a,l,o,n,r),s=r[r.length-1])),a=l,c+=t}}(e,n,r,i,o,s),s}(a,o,n,s,m,x):C;for(let t=0;t<=e.length;t++){let o=0===t?m:e[t-1],n=t<e.length?e[t]:x;!function(e,t,i,o,n,s){let a=0,l=0;for(let n=t;n<i;n++){let t=o[e[n]];t&&(l=Math.max(l,t.height))}for(let s=t;s<i;s++){let t=e[s],i=o[t];i?(n[s]=a+i.anchorX,a+=i.advance):(r.A.warn(`Missing character: ${t} (${t.codePointAt(0)})`)(),n[s]=a,a+=32)}s[0]=a,s[1]=l}(a,o,n,s,c,p);for(let e=o;e<n;e++)f[e]=y,d[e]=p[0];h++,y+=i,g[0]=Math.max(g[0],p[0])}m=x}"\n"===t&&(c[m]=0,f[m]=0,d[m]=0,m++)}return g[1]=h*i,{x:c,y:f,rowWidth:d,size:g}}(a(e,t)||"",n,c*s,l,f*s,o)}getUniformTransitionValue(e,t){return"outlineColor"===e?(0,o.jI)(t,!this.usesNormalizedColors()||t===S):super.getUniformTransitionValue(e,t)}renderLayers(){let{startIndices:e,numInstances:t,getText:i,fontAtlasManager:{atlas:o,mapping:n},styleVersion:r}=this.state,{data:s,_dataDiff:l,getPosition:c,getColor:f,getSize:d,getAngle:u,getPixelOffset:g,getBackgroundColor:p,getBorderColor:h,getBorderWidth:y,getContentBox:x,backgroundBorderRadius:v,backgroundPadding:C,background:w,billboard:_,fontSettings:P,outlineWidth:L,outlineColor:O,sizeScale:A,sizeUnits:k,sizeMinPixels:M,sizeMaxPixels:E,contentCutoffPixels:T,contentAlignHorizontal:R,contentAlignVertical:F,transitions:G,updateTriggers:j}=this.props,B=this.getSubLayerColorAccessor(f,S),D=this.getSubLayerColorAccessor(p,I),N=this.getSubLayerColorAccessor(h,S),W=this.getSubLayerClass("characters",a.A),U=this.getSubLayerClass("background",b.A),{fontSize:V}=this.state.fontAtlasManager.props;return[w&&new U({getFillColor:D,getLineColor:N,getLineWidth:y,borderRadius:v,padding:C,getPosition:c,getSize:d,getAngle:u,getPixelOffset:g,getClipRect:x,billboard:_,sizeScale:A,sizeUnits:k,sizeMinPixels:M,sizeMaxPixels:E,fontSize:V,transitions:G&&{getPosition:G.getPosition,getAngle:G.getAngle,getSize:G.getSize,getFillColor:G.getBackgroundColor,getLineColor:G.getBorderColor,getLineWidth:G.getBorderWidth,getPixelOffset:G.getPixelOffset}},this.getSubLayerProps({id:"background",updateTriggers:{getPosition:j.getPosition,getAngle:j.getAngle,getSize:j.getSize,getFillColor:z(j.getBackgroundColor,this.usesNormalizedColors()),getLineColor:z(j.getBorderColor,this.usesNormalizedColors()),getLineWidth:j.getBorderWidth,getPixelOffset:j.getPixelOffset,getBoundingRect:{getText:j.getText,getTextAnchor:j.getTextAnchor,getAlignmentBaseline:j.getAlignmentBaseline,styleVersion:r}}}),{data:s.attributes&&s.attributes.background?{length:s.length,attributes:s.attributes.background}:s,_dataDiff:l,autoHighlight:!1,getBoundingRect:this.getBoundingRect}),new W({sdf:P.sdf,smoothing:Number.isFinite(P.smoothing)?P.smoothing:m.smoothing,outlineWidth:L/(P.radius||m.radius),outlineColor:O,outlineColorUseByteColors:!this.isUniformTransitionValue("outlineColor")&&(!this.usesNormalizedColors()||O===S),iconAtlas:o,iconMapping:n,getPosition:c,getColor:B,getSize:d,getAngle:u,getPixelOffset:g,getContentBox:x,billboard:_,sizeScale:A,sizeUnits:k,sizeMinPixels:M,sizeMaxPixels:E,fontSize:V,contentCutoffPixels:T,contentAlignHorizontal:R,contentAlignVertical:F,transitions:G&&{getPosition:G.getPosition,getAngle:G.getAngle,getColor:G.getColor,getSize:G.getSize,getPixelOffset:G.getPixelOffset,getContentBox:G.getContentBox}},this.getSubLayerProps({id:"characters",updateTriggers:{all:j.getText,getPosition:j.getPosition,getAngle:j.getAngle,getColor:z(j.getColor,this.usesNormalizedColors()),getSize:j.getSize,getPixelOffset:j.getPixelOffset,getContentBox:j.getContentBox,getIconOffsets:{getTextAnchor:j.getTextAnchor,getAlignmentBaseline:j.getAlignmentBaseline,styleVersion:r}}}),{data:s,_dataDiff:l,startIndices:e,numInstances:t,getIconOffsets:this.getIconOffsets,getIcon:i})]}static set fontAtlasCacheLimit(e){r.A.assert(Number.isFinite(e)&&e>=3,"Invalid cache limit"),x=new y(e)}}A.defaultProps=O,A.layerName="TextLayer";let k=A},920157(e,t,i){i.d(t,{Z:()=>n});let o={none:0,start:1,center:2,end:3},n={name:"text",vs:`\
layout(std140) uniform textUniforms {
  highp vec2 cutoffPixels;
  highp ivec2 align;
  highp float fontSize;
  bool flipY;
} text;

#define ALIGN_MODE_START ${o.start}
#define ALIGN_MODE_CENTER ${o.center}
#define ALIGN_MODE_END ${o.end}
`,getUniforms:({contentCutoffPixels:e=[0,0],contentAlignHorizontal:t="none",contentAlignVertical:i="none",fontSize:n,viewport:r})=>({cutoffPixels:e,align:[o[t],o[i]],fontSize:n,flipY:r?.flipY??!1}),uniformTypes:{cutoffPixels:"vec2<f32>",align:"vec2<i32>",fontSize:"f32",flipY:"f32"}}},478009(e,t,i){function o(e,t,i={}){return function(e,t={}){var i;return(i=function(e,t={}){let{start:i=0,end:o=e.length,plane:r="xy"}=t,s=t.size||2,a=0,l=n[r[0]],c=n[r[1]];for(let t=i,n=o-s;t<o;t+=s)a+=(e[t+l]-e[n+l])*(e[t+c]+e[n+c]),n=t;return a/2}(e,t))>0?"clockwise":i<0?"counter-clockwise":"none"}(e,i)!==t&&(function(e,t){let{start:i=0,end:o=e.length,size:n=2}=t,r=(o-i)/n,s=Math.floor(r/2);for(let t=0;t<s;++t){let o=i+t*n,s=i+(r-1-t)*n;for(let t=0;t<n;++t){let i=e[o+t];e[o+t]=e[s+t],e[s+t]=i}}}(e,i),!0)}i.d(t,{UD:()=>o});let n={x:0,y:1,z:2}},658974(e,t,i){i.d(t,{A:()=>n});let o=new Float64Array(256);for(let e=0;e<256;e++){let t=.5-Math.pow(e/255,1/2.2);o[e]=t*Math.abs(t)}o[255]=-1e20;class n{constructor({fontSize:e=24,buffer:t=3,radius:i=8,cutoff:o=.25,fontFamily:n="sans-serif",fontWeight:r="normal",fontStyle:s="normal",lang:a=null}={}){t=this.buffer=Math.round(t),this.radius=i,this.cutoff=o,this.lang=a;let l=this.size=Math.ceil(e)+4*t,c=this._createCanvas(l),f=this.ctx=c.getContext("2d",{willReadFrequently:!0});f.font=`${s} ${r} ${e}px ${n}`,f.textBaseline="alphabetic",f.textAlign="left",f.fillStyle="black",a&&(f.lang=a);let d=(this.maxGlyphDim=l-t)+2*t;this.gridOuter=new Float64Array(d*d),this.gridInner=new Float64Array(d*d),this.f=new Float64Array(d),this.z=new Float64Array(d+1),this.v=new Uint16Array(d)}_createCanvas(e){if("u">typeof OffscreenCanvas)return new OffscreenCanvas(e,e);let t=document.createElement("canvas");return t.width=t.height=e,t}draw(e){let{width:t,actualBoundingBoxAscent:i,actualBoundingBoxDescent:n,actualBoundingBoxLeft:s,actualBoundingBoxRight:a}=this.ctx.measureText(e),l=Math.ceil(i),c=Math.floor(-s),f=Math.max(0,Math.min(this.maxGlyphDim,Math.ceil(a)-c)),d=Math.max(0,Math.min(this.maxGlyphDim,l+Math.ceil(n))),u=f+2*this.buffer,g=d+2*this.buffer,p=u*g,h=new Uint8ClampedArray(p),y={data:h,width:u,height:g,glyphWidth:f,glyphHeight:d,glyphTop:l,glyphLeft:c,glyphAdvance:t};if(0===f||0===d)return y;let{ctx:m,buffer:x,gridInner:v,gridOuter:C}=this;m.clearRect(x,x,f,d),m.fillText(e,x-c,x+l);let w=m.getImageData(x,x,f,d);C.fill(1e20,0,p),v.fill(0,0,p);let _=3;for(let e=0;e<d;e++){let t=(e+x)*u+x;for(let e=0;e<f;e++,_+=4,t++){let e=w.data[_];if(0===e)continue;let i=o[e];C[t]=Math.max(0,i),v[t]=Math.max(0,-i)}}r(C,0,0,u,g,u,this.f,this.v,this.z,x);let b=Math.min(x,1);r(v,x-b,x-b,f+2*b,d+2*b,u,this.f,this.v,this.z);let P=255/this.radius,L=255*(1-this.cutoff);for(let e=0;e<p;e++){let t=Math.sqrt(C[e])-Math.sqrt(v[e]);h[e]=L-P*t}return y}}function r(e,t,i,o,n,a,l,c,f,d=0){for(let r=t+d;r<t+o-d;r++)s(e,i*a+r,a,n,l,c,f);for(let r=i;r<i+n;r++)s(e,r*a+t,1,o,l,c,f)}function s(e,t,i,o,n,r,s){r[0]=0,s[0]=-1e20,s[1]=1e20,n[0]=e[t];for(let a=1,l=0;a<o;a++){let o,c=n[a]=e[t+a*i],f=a*a;do{let e=r[l];o=(c-n[e]+f-e*e)/(a-e)/2}while(o<=s[l]&&--l>-1)r[++l]=a,s[l]=o,s[l+1]=1e20}for(let a=0,l=0;a<o;a++){for(;s[l+1]<a;)l++;let o=r[l],c=a-o;e[t+a*i]=n[o]+c*c}}},68861(e,t,i){i.d(t,{Hp:()=>r,oM:()=>n});var o=i(774319);class n{constructor(e){this.length=0,this.nullCount=0,this.coordinateCount=0,this.partCount=0,this.ringCount=0,this.eventStack=[],this.mode=e.mode,this.encoding=e.encoding,this.dimension=e.dimension||"xy",this.coordinateLayout=e.coordinateLayout||"interleaved",this.offsetType=e.offsetType||"int32",this.coordinateType=e.coordinateType||"float64",this.target="write"===e.mode?e.target:void 0,this.target&&this.initializeTargetOffsets(this.target)}append(e){let t=this.length++;if(!e)return this.nullCount++,this.appendNull(t),this;let i=(0,o.Ld)(this.encoding);if(e.type!==i)throw Error(`GeoArrowBuilder for ${this.encoding} cannot append ${e.type}`);if("GeometryCollection"===e.type)throw Error("GeoArrowBuilder only accepts concrete geometry families");this.target&&c(this.target.validity,t);let n=f(this.encoding),r=e.coordinates;if(0===n)this.writeCoordinateValues(r);else if(1===n)this.writeCoordinateList(r),this.writeOffset(this.target?.geometryOffsets,t+1,this.coordinateCount);else if(2===n){for(let e of r)this.writeCoordinateList(e),this.partCount++,this.writeOffset(this.target?.partOffsets,this.partCount,this.coordinateCount);this.writeOffset(this.target?.geometryOffsets,t+1,this.partCount)}else{for(let e of r){for(let t of e)this.writeCoordinateList(t),this.ringCount++,this.writeOffset(this.target?.ringOffsets,this.ringCount,this.coordinateCount);this.partCount++,this.writeOffset(this.target?.partOffsets,this.partCount,this.ringCount)}this.writeOffset(this.target?.geometryOffsets,t+1,this.partCount)}return this}getMeasurement(){let e=f(this.encoding);return{length:this.length,nullCount:this.nullCount,coordinateCount:this.coordinateCount,geometryOffsetCount:e>=1?this.length+1:0,partOffsetCount:e>=2?this.partCount+1:0,ringOffsetCount:e>=3?this.ringCount+1:0}}allocateTarget(){var e,t,i,n,r;let s,a,l,c,f;if("measure"!==this.mode)throw Error("Only a measure builder can allocate a target");return e=this.getMeasurement(),s=(t={encoding:this.encoding,dimension:this.dimension,coordinateLayout:this.coordinateLayout,offsetType:this.offsetType,coordinateType:this.coordinateType}).dimension||"xy",a=(0,o.aJ)(s),l="float32"===t.coordinateType?Float32Array:Float64Array,c="interleaved"===(t.coordinateLayout||"interleaved")?new l(e.coordinateCount*a):(i=l,n=e.coordinateCount,r=s,{x:new i(n),y:new i(n),z:"xyz"===r||"xyzm"===r?new i(n):void 0,m:"xym"===r||"xyzm"===r?new i(n):void 0}),f="int64"===t.offsetType?BigInt64Array:Int32Array,{validity:new Uint8Array(Math.ceil(e.length/8)),coordinates:c,geometryOffsets:e.geometryOffsetCount?new f(e.geometryOffsetCount):void 0,partOffsets:e.partOffsetCount?new f(e.partOffsetCount):void 0,ringOffsets:e.ringOffsetCount?new f(e.ringOffsetCount):void 0}}finish(){if(!this.target)throw Error("A measure builder has no finished column");let e=this.getMeasurement();var t=this.target,i=e,n=(0,o.aJ)(this.dimension);if((t.coordinates instanceof Float32Array||t.coordinates instanceof Float64Array?t.coordinates.length/n:t.coordinates.x.length)<i.coordinateCount||8*t.validity.length<i.length)throw Error("GeoArrowBuilder target is smaller than its measured output");let r=function(e,t,i,n){let r=(0,o.aJ)(i);if("interleaved"===n)return{kind:"fixed-size-list",length:t,size:r,child:{kind:"primitive",length:t*r,values:e}};let s={x:{kind:"primitive",length:t,values:e.x},y:{kind:"primitive",length:t,values:e.y}};return e.z&&(s.z={kind:"primitive",length:t,values:e.z}),e.m&&(s.m={kind:"primitive",length:t,values:e.m}),{kind:"struct",length:t,children:s}}(this.target.coordinates,e.coordinateCount,this.dimension,this.coordinateLayout),s=f(this.encoding),a=r;return s>=3&&(a={kind:"list",length:this.ringCount,offsets:this.target.ringOffsets,child:a}),s>=2&&(a={kind:"list",length:this.partCount,offsets:this.target.partOffsets,child:a}),a=s>=1?{kind:"list",length:this.length,offsets:this.target.geometryOffsets,child:a,validity:{values:this.target.validity}}:{...a,validity:{values:this.target.validity}},{encoding:this.encoding,dimension:this.dimension,coordinateLayout:this.coordinateLayout,chunks:[a]}}static build(e,t){let i=new n({...t,mode:"measure"});for(let t of e)i.append(t);let o=new n({...t,mode:"write",target:i.allocateTarget()});for(let t of e)o.append(t);return o.finish()}appendNull(e){let t=f(this.encoding);0===t?this.writeCoordinateValues(Array((0,o.aJ)(this.dimension)).fill(0)):this.writeOffset(this.target?.geometryOffsets,e+1,1===t?this.coordinateCount:this.partCount)}writeCoordinateList(e){for(let t of e)this.writeCoordinateValues(t)}writeCoordinateValues(e){var t,i,n,r;let s=(0,o.aJ)(this.dimension);if(0===e.length&&("geoarrow.point"===this.encoding||"geoarrow.multipoint"===this.encoding)&&(e=Array(s).fill(NaN)),e.length!==s)throw Error(`Expected ${s} coordinate values for ${this.dimension}`);this.target&&(t=this.target.coordinates,i=this.coordinateCount,n=e,r=this.dimension,t instanceof Float32Array||t instanceof Float64Array?t.set(n,i*n.length):(t.x[i]=n[0],t.y[i]=n[1],"xyz"===r?t.z[i]=n[2]:"xym"===r?t.m[i]=n[2]:"xyzm"===r&&(t.z[i]=n[2],t.m[i]=n[3]))),this.coordinateCount++}writeCoordinateComponents(e,t,i,n,r){this.target&&function(e,t,i,n,r,s,a){if(e instanceof Float32Array||e instanceof Float64Array){let l=t*(0,o.aJ)(a);e[l]=i,e[l+1]=n,"xyz"===a?e[l+2]=r:"xym"===a?e[l+2]=s:"xyzm"===a&&(e[l+2]=r,e[l+3]=s);return}e.x[t]=i,e.y[t]=n,"xyz"===a?e.z[t]=r:"xym"===a?e.m[t]=s:"xyzm"===a&&(e.z[t]=r,e.m[t]=s)}(this.target.coordinates,this.coordinateCount,e,t,"xyz"===r||"xyzm"===r?i??0:0,"xym"===r||"xyzm"===r?n??0:0,this.dimension),this.coordinateCount++}beginGeometry(e,t=this.dimension,i){let n=(0,o.Ld)(this.encoding)===e,r=n?this.length++:-1;return this.eventStack.push({type:e,dimension:t,direct:n,rowIndex:r,ringStarted:!1,polygonStarted:!1,...n?{}:{rings:[],polygons:[]},...n?{}:{children:[]}}),this}beginPolygon(){let e=this.eventStack[this.eventStack.length-1];if(!e||"MultiPolygon"!==e.type)throw Error("beginPolygon must follow beginGeometry('MultiPolygon')");return e.direct?(this.finishEventRing(e),this.finishEventPolygon(e),e.polygonStarted=!0):(e.currentPolygon=[],e.polygons.push(e.currentPolygon),e.currentRing=void 0),this}beginRing(e){let t=this.eventStack[this.eventStack.length-1];if(!t)throw Error("beginRing must follow beginGeometry");return t.direct?(this.finishEventRing(t),t.ringStarted=!0):(t.currentRing=[],"MultiPolygon"===t.type?(t.currentPolygon||this.beginPolygon(),t.currentPolygon.push(t.currentRing)):t.rings.push(t.currentRing)),this}writeCoordinate(e,t,i,n){let r=this.eventStack[this.eventStack.length-1];if(!r)throw Error("writeCoordinate must follow beginGeometry");if("number"==typeof e&&r.direct)return this.writeCoordinateComponents(e,t,i,n,r.dimension),this;let s=Array.isArray(e)?[...e]:[e,t,...void 0===i?[]:[i],...void 0===n?[]:[n]],a=(0,o.aJ)(r.dimension);if(s.length!==a)throw Error(`Expected ${a} coordinate values for ${r.dimension}`);return r.direct?this.writeCoordinateValues(function(e,t,i){if(t===i)return[...e];let o=l(t);return l(i).map(t=>{let i=o.indexOf(t);return i>=0?e[i]??0:0})}(s,r.dimension,this.dimension)):"Point"===r.type?r.rings=[[s]]:(r.currentRing||this.beginRing(),r.currentRing.push(s)),this}writeCoordinateFromDimension(e,t,i,o,n){let r=this.eventStack[this.eventStack.length-1];if(!r)throw Error("writeCoordinateFromDimension must follow beginGeometry");if(r.direct)return this.writeCoordinateComponents(e,t,i,o,n),this;let s=l(r.dimension).map(r=>"x"===r?e:"y"===r?t:"z"===r?"xyz"===n||"xyzm"===n?i??0:0:"xym"===n||"xyzm"===n?o??0:0);return this.writeCoordinate(s)}endGeometry(){let e,t=this.eventStack.pop();if(!t)throw Error("endGeometry without beginGeometry");if(t.direct){this.finishEventRing(t),this.finishEventPolygon(t);let e=f(this.encoding);return e>=1&&this.writeOffset(this.target?.geometryOffsets,t.rowIndex+1,1===e?this.coordinateCount:this.partCount),this.target&&c(this.target.validity,t.rowIndex),this}let i=t.rings||[];switch(t.type){case"Point":e={type:"Point",coordinates:i[0]?.[0]||[]};break;case"LineString":e={type:"LineString",coordinates:i[0]||[]};break;case"MultiPoint":e={type:"MultiPoint",coordinates:i.flat()};break;case"Polygon":e={type:"Polygon",coordinates:i};break;case"MultiLineString":e={type:"MultiLineString",coordinates:i};break;case"MultiPolygon":e={type:"MultiPolygon",coordinates:t.polygons?.length?t.polygons:[i]};break;case"GeometryCollection":e={type:"GeometryCollection",geometries:t.children||[]}}let o=this.eventStack[this.eventStack.length-1];return o?.type==="GeometryCollection"?o.children.push(e):this.append(e),this}writeOffset(e,t,i){e&&(e instanceof BigInt64Array?e[t]=BigInt(i):e[t]=i)}finishEventRing(e){e.direct&&e.ringStarted&&("geoarrow.multipolygon"===this.encoding?(this.ringCount++,this.writeOffset(this.target?.ringOffsets,this.ringCount,this.coordinateCount)):f(this.encoding)>=2&&(this.partCount++,this.writeOffset(this.target?.partOffsets,this.partCount,this.coordinateCount)),e.ringStarted=!1)}finishEventPolygon(e){e.direct&&e.polygonStarted&&("geoarrow.multipolygon"===this.encoding&&(this.partCount++,this.writeOffset(this.target?.partOffsets,this.partCount,this.ringCount)),e.polygonStarted=!1)}initializeTargetOffsets(e){this.writeOffset(e.geometryOffsets,0,0),this.writeOffset(e.partOffsets,0,0),this.writeOffset(e.ringOffsets,0,0)}}function r(e,t,i,o,n){return"geoarrow.geometry"===t?s(e,i,o,n):a(e,i,o,n)}function s(e,t,i,r,l=0){let c=[...r?.[l]??new Set(e.filter(Boolean).map(e=>e.type))],f=c[0]||"Point",u=new Map;for(let e of c.length?c:[f])u.set(e,[]);let g=new Int8Array(e.length),p=new Int32Array(e.length);for(let t=0;t<e.length;t++){let o=e[t],n=o?.type||f,r=u.get(n)||[];g[t]=d(n,i),p[t]=r.length,r.push(o),u.set(n,r)}let h=[...u.entries()].sort(([e],[t])=>d(e,i)-d(t,i)).map(([e,s])=>{let c="GeometryCollection"===e?a(s,t,i,r,l):n.build(s,{...t,dimension:i,encoding:(0,o.v_)(e)}).chunks[0];return{name:e,typeId:d(e,i),encoding:(0,o.v_)(e),dimension:i,coordinateLayout:t.coordinateLayout||"interleaved",data:c}});return{kind:"dense-union",length:e.length,typeIds:g,valueOffsets:p,children:h}}function a(e,t,i,o,n=0){let r="int64"===t.offsetType?new BigInt64Array(e.length+1):new Int32Array(e.length+1),l=new Uint8Array(Math.ceil(e.length/8)),f=[];for(let t=0;t<e.length;t++){let i=e[t];if(i?.type==="GeometryCollection"){for(let e of i.geometries)f.push(e);c(l,t)}r instanceof BigInt64Array?r[t+1]=BigInt(f.length):r[t+1]=f.length}return{kind:"list",length:e.length,offsets:r,child:s(f,t,i,o,n+1),validity:{values:l}}}function l(e){switch(e){case"xy":return["x","y"];case"xyz":return["x","y","z"];case"xym":return["x","y","m"];case"xyzm":return["x","y","z","m"]}}function c(e,t){e[t>>3]|=1<<(7&t)}function f(e){switch(e){case"geoarrow.point":return 0;case"geoarrow.linestring":case"geoarrow.multipoint":return 1;case"geoarrow.polygon":case"geoarrow.multilinestring":return 2;case"geoarrow.multipolygon":return 3}}function d(e,t="xy"){let i=["Point","LineString","Polygon","MultiPoint","MultiLineString","MultiPolygon","GeometryCollection"].indexOf(e),o=["xy","xyz","xym","xyzm"].indexOf(t);return i<0||o<0?1:4*i+o+1}},42687(e,t,i){i.d(t,{Dt:()=>F,R1:()=>M,pd:()=>d,pm:()=>T});var o=i(648918),n=i(54022),r=i(338470),s=i(774319),a=i(68861),l=i(847186);let c=new TextEncoder,f=new TextDecoder;function d(e,t={}){var i,n,r;if("geoarrow.wkb"!==e.encoding)throw Error("Expected a geoarrow.wkb column");let c=[],f=new Set,p=[],h=new Set,y=!1,m="xy";for(let i of e.chunks){if("serialized"!==i.kind)throw Error("Serialized column contains native storage");let e=new Uint8Array(i.length).fill(255),n=new Uint8Array(i.length);for(let r=0;r<i.length;r++){if(!(0,l.yV)(i.validity,r)){y=!0;continue}let a=U(i,r),c=(0,o.Wo)(a),d=L(c.geometryType),u=c.dimension;if("GeometryCollection"===c.geometryType){let e=[],i=-1;(0,o.m4)(a,{geometry:(t,o,n)=>{var r;if(u=(0,s.SO)(u,t.dimension),i>=0&&n>i)return;for(i=-1;e.length&&n<=e[e.length-1].depth;)e.pop();let a=e[e.length-1];a&&(p[r=a.level]||(p[r]=new Set),p[a.level].add(_(t.geometryType,t.dimension))),"GeometryCollection"===t.geometryType?e.push({depth:n,level:a?a.level+1:0}):a&&(i=n)}},t.traversal)}e[r]=d,n[r]=z(u),h.add(d),f.add(4*d+n[r]+1),m=(0,s.SO)(m,u)}c.push({families:e,dimensions:n})}let x=(i=t.dimension,n=e.dimension,r=m,i&&"infer"!==i?"preserve"===i?n:i:r),P=!!(t.dimension&&"infer"!==t.dimension);if(P)for(let e of(f.clear(),c))for(let t=0;t<e.families.length;t++){let i=e.families[t];255!==i&&(e.dimensions[t]=z(x),f.add(4*i+z(x)+1))}let M=A(t.encoding,h);!function(e,t){if("geoarrow.geometry"===e)return;if("geoarrow.geometrycollection"===e){let e=L("GeometryCollection");if([...t].some(t=>t!==e))throw Error("Rows cannot be represented as geoarrow.geometrycollection");return}let i=k(e);for(let o of t){let t=b[o];if(t!==i&&("Point"!==t||"MultiPoint"!==i)&&("LineString"!==t||"MultiLineString"!==i)&&("Polygon"!==t||"MultiPolygon"!==i))throw Error(`Rows cannot be represented as ${e}`)}}(M,h);let E={dimension:x,coordinateLayout:t.coordinateLayout||"interleaved",coordinateType:t.coordinateType||"float64",offsetType:t.offsetType||"int32"};if("geoarrow.geometry"!==M&&"geoarrow.geometrycollection"!==M){let i=e.chunks.map((e,i)=>{var o,n,r,s,l;let f,d;return o=e,n=c[i],r=M,s=E,l=t.traversal,f=new a.oM({...s,encoding:r,mode:"measure"}),u(o,n,r,f,l),d=new a.oM({...s,encoding:r,mode:"write",target:f.allocateTarget()}),u(o,n,r,d,l),d.finish().chunks[0]});return V(e,{encoding:M,dimension:x,coordinateLayout:E.coordinateLayout,chunks:i})}if("geoarrow.geometrycollection"===M){let i=v(p,x,P),o=e.chunks.map((e,o)=>g(e,c[o],void 0,i,E,t.traversal,P?x:void 0));return V(e,{encoding:M,dimension:x,coordinateLayout:E.coordinateLayout,chunks:o})}0===f.size&&f.add(_("Point",x)),y&&f.add(_("Point",x));let T=[...f].sort((e,t)=>e-t),R=e.chunks.map((e,i)=>(function(e,t,i,o,n,r,s){let l=new Map;for(let e of i){let t=I(e);if("GeometryCollection"!==t){let i=w(t);l.set(e,new a.oM({...n,encoding:i,dimension:O(e),mode:"measure"}))}}let c=new Int8Array(e.length),f=new Int32Array(e.length),d=new Map,u=i[0];for(let i=0;i<e.length;i++){let o=t.families[i],n=255===o?u:function(e,t){return 4*e+t+1}(o,t.dimensions[i]);c[i]=n,f[i]=d.get(n)||0,d.set(n,f[i]+1);let s=l.get(n);s&&(255===o?s.append(null):C(U(e,i),s,S(n),r))}let p=new Map;for(let e of i){if("GeometryCollection"===I(e))continue;let t=l.get(e);p.set(e,new a.oM({...n,encoding:w(S(e)),dimension:O(e),mode:"write",target:t.allocateTarget()}))}for(let i=0;i<e.length;i++){let o=t.families[i],n=255===o?u:function(e,t){return 4*e+t+1}(o,t.dimensions[i]),s=p.get(n);s&&(255===o?s.append(null):C(U(e,i),s,S(n),r))}let h=i.map(i=>{let a=I(i);if("GeometryCollection"===a)return{name:a,typeId:i,encoding:"geoarrow.geometrycollection",dimension:O(i),coordinateLayout:n.coordinateLayout,data:g(e,t,i,o,{...n,dimension:O(i)},r,s)};let l=p.get(i).finish();return{name:I(i),typeId:i,encoding:l.encoding,dimension:l.dimension,coordinateLayout:l.coordinateLayout,data:l.chunks[0]}});return{kind:"dense-union",length:e.length,typeIds:c,valueOffsets:f,children:h}})(e,c[i],T,v(p,x,P),E,t.traversal,P?x:void 0));return V(e,{encoding:"geoarrow.geometry",dimension:x,coordinateLayout:E.coordinateLayout,chunks:R})}function u(e,t,i,o,n){let r=k(i);for(let i=0;i<e.length;i++)255===t.families[i]?o.append(null):C(U(e,i),o,r,n)}function g(e,t,i,o,n,r,s){let l=o.map(e=>h(e,n));0===l.length&&l.push(h([],n)),p(e,t,i,(e,t)=>{t?y(e,l,void 0,n.dimension,r,s):l[0].rowCount++});let c=l.map(e=>(function(e,t){let i="int64"===t.offsetType?BigInt64Array:Int32Array,o=new Map;for(let[i,n]of e.builders)o.set(i,new a.oM({...t,encoding:w(S(i)),dimension:O(i),mode:"write",target:n.allocateTarget()}));return{schema:e.schema,rowCursor:0,childCursor:0,offsets:new i(e.rowCount+1),typeIds:new Int8Array(e.childCount),valueOffsets:new Int32Array(e.childCount),childCounts:new Map,builders:o}})(e,n));p(e,t,i,(e,t)=>{t?y(e,l,c,n.dimension,r,s):x(c[0],0)});let f=function e(t,i,o,n){let r=i[t],s=o[t],a=r.schema.map(r=>{let a=I(r);if("GeometryCollection"===a)return{name:a,typeId:r,encoding:"geoarrow.geometrycollection",dimension:O(r),coordinateLayout:n.coordinateLayout,data:e(t+1,i,o,n)};let l=s.builders.get(r).finish();return{name:a,typeId:r,encoding:l.encoding,dimension:l.dimension,coordinateLayout:l.coordinateLayout,data:l.chunks[0]}});return{kind:"list",length:r.rowCount,offsets:s.offsets,child:{kind:"dense-union",length:r.childCount,typeIds:s.typeIds,valueOffsets:s.valueOffsets,children:a}}}(0,l,c,n);if(void 0!==i)return f;let d=new Uint8Array(Math.ceil(f.length/8));for(let e=0;e<t.families.length;e++)t.families[e]===L("GeometryCollection")&&(d[e>>3]|=1<<(7&e));return{...f,validity:{values:d}}}function p(e,t,i,o){let n=L("GeometryCollection");for(let r=0;r<e.length;r++){let s=t.families[r];if(void 0===i)if(255===s)o(void 0,!1);else if(s===n)o(U(e,r),!0);else throw Error("Rows cannot be represented as geoarrow.geometrycollection");else s===n&&4*s+t.dimensions[r]+1===i&&o(U(e,r),!0)}}function h(e,t){let i=new Map;for(let o of e){let e=I(o);"GeometryCollection"!==e&&i.set(o,new a.oM({...t,encoding:w(e),dimension:O(o),mode:"measure"}))}return{schema:e,rowCount:0,childCount:0,builders:i}}function y(e,t,i,n,r,s){let a,l=[],c=()=>{a?.builder.endGeometry(),a=void 0};(0,o.m4)(e,{geometry:(e,o,r)=>{if(a&&r>a.rootDepth)return void("MultiLineString"===a.rootType&&"LineString"===e.geometryType?a.builder.beginRing(o):"MultiPolygon"===a.rootType&&"Polygon"===e.geometryType&&a.builder.beginPolygon());for(c();l.length&&r<=l[l.length-1].depth;)l.pop();let f=l[l.length-1];if("GeometryCollection"===e.geometryType){f&&m(t[f.level],i?.[f.level],_("GeometryCollection",n));let e=f?f.level+1:0;t[e]||(t[e]=h([],{dimension:n,coordinateLayout:"interleaved",coordinateType:"float64",offsetType:"int32"})),i?x(i[e],o||0):t[e].rowCount++,l.push({depth:r,level:e});return}if(!f)throw Error("Expected a GeometryCollection root");let d=_(e.geometryType,s||e.dimension);m(t[f.level],i?.[f.level],d);let u=i?i[f.level].builders.get(d):t[f.level].builders.get(d);if(!u)throw Error(`Missing GeometryCollection child schema for type ID ${d}`);u.beginGeometry(e.geometryType,e.dimension,o),a={builder:u,rootDepth:r,rootType:e.geometryType}},ring:e=>a?.builder.beginRing(e),coordinate:(e,t,i,o,n)=>a?.builder.writeCoordinateFromDimension(e,t,i,o,n)},r),c()}function m(e,t,i){if(!t)return void e.childCount++;let o=t.childCursor++;t.typeIds[o]=i,t.valueOffsets[o]=t.childCounts.get(i)||0,t.childCounts.set(i,t.valueOffsets[o]+1)}function x(e,t){var i,o,n;e.rowCursor++,i=e.offsets,o=e.rowCursor,n=e.childCursor+t,i instanceof BigInt64Array?i[o]=BigInt(n):i[o]=n}function v(e,t,i){return e.map(e=>[...e].map(e=>i||"GeometryCollection"===I(e)?_(I(e),t):e).filter((e,t,i)=>i.indexOf(e)===t).sort((e,t)=>e-t))}function C(e,t,i,n){let r;(0,o.m4)(e,{geometry:(e,o,n)=>{0===n?(r=e.geometryType,t.beginGeometry(i,e.dimension,o),"LineString"===r&&"MultiLineString"===i&&t.beginRing(o),"Polygon"===r&&"MultiPolygon"===i&&t.beginPolygon()):"MultiLineString"===r&&"LineString"===e.geometryType?t.beginRing(o):"MultiPolygon"===r&&"Polygon"===e.geometryType&&t.beginPolygon()},ring:e=>{("Polygon"===r||"MultiPolygon"===r)&&t.beginRing(e)},coordinate:(e,i,o,n,r)=>{t.writeCoordinateFromDimension(e,i,o,n,r)}},n),t.endGeometry()}function w(e){if("GeometryCollection"===e)throw Error("GeometryCollection requires collection storage");return`geoarrow.${e.toLowerCase()}`}function _(e,t){var i;return i=L(e),4*i+z(t)+1}let b=["Point","LineString","Polygon","MultiPoint","MultiLineString","MultiPolygon","GeometryCollection"],P=["xy","xyz","xym","xyzm"];function L(e){return b.indexOf(e)}function z(e){return P.indexOf(e)}function I(e){return b[Math.floor((e-1)/4)]}function S(e){let t=I(e);if("GeometryCollection"===t)throw Error("GeometryCollection requires collection storage");return t}function O(e){return P[(e-1)%4]}function A(e,t){if(e&&"native"!==e)return e;if(1!==t.size)return"geoarrow.geometry";let i=b[[...t][0]];return"GeometryCollection"===i?"geoarrow.geometrycollection":w(i)}function k(e){let t=b.find(t=>`geoarrow.${t.toLowerCase()}`===e);if(!t||"GeometryCollection"===t)throw Error(`Unsupported target encoding ${e}`);return t}function M(e){return"geoarrow.wkb"===e.encoding?e:V(e,{encoding:"geoarrow.wkb",dimension:e.dimension,coordinateLayout:null,chunks:e.chunks.map(t=>(function(e,t){let i=new Int32Array(t.length+1),o=new Uint8Array(Math.ceil(t.length/8)),n=0;for(let s=0;s<t.length;s++){let a=0;if(E(t,s,e.encoding)){let i=j(t,s,e.encoding,e.dimension),n=new r.U({mode:"measure",dimension:i});G(n,t,s,e.encoding,i),a=n.finishGeometry(),o[s>>3]|=1<<(7&s)}else n++;let l=i[s]+a;if(l>0x7fffffff)throw Error("WKB geometry chunk exceeds Int32 offsets");i[s+1]=l}let s=new Uint8Array(i[i.length-1]);for(let o=0;o<t.length;o++){if(!E(t,o,e.encoding))continue;let n=j(t,o,e.encoding,e.dimension),a=new r.U({mode:"write",target:s,byteOffset:i[o],dimension:n});if(G(a,t,o,e.encoding,n),i[o]+a.finishGeometry()!==i[o+1])throw Error("WKB measure and write passes produced different byte lengths")}return{kind:"serialized",encoding:"binary",length:t.length,offsets:i,values:s,...n?{validity:{values:o}}:{}}})(e,t))})}function E(e,t,i){if(!(0,l.yV)(e.validity,t))return!1;if("geoarrow.geometry"!==i||"dense-union"!==e.kind)return!0;let o=(e.offset||0)+t,n=e.children.find(t=>t.typeId===e.typeIds[o]),r=e.valueOffsets[o];return!!(n&&r>=0&&r<n.data.length&&(0,l.yV)(n.data.validity,r))}function T(e,t={}){if("geoarrow.wkt"!==e.encoding)throw Error("Expected a geoarrow.wkt column");let i=t.dimension??e.dimension,o=t.coordinateLayout??"interleaved",r={dimension:i,coordinateLayout:o,coordinateType:t.coordinateType,offsetType:t.offsetType},l=t.encoding??"native",c={inferDimensions:void 0!==t.dimension,allowMissingInheritedOrdinates:!0},f=[];if("native"===l||"geoarrow.geometry"===l||"geoarrow.geometrycollection"===l)for(let t of e.chunks)for(let e of R(t,e=>(0,n.SD)(e,c)))e&&function e(t,i,o){if(i[o]??(i[o]=new Set),i[o].add(t.type),"GeometryCollection"===t.type)for(let n of t.geometries)e(n,i,o+1)}(e,f,0);let d=f[0]??new Set,u="native"===l?0===d.size?"geoarrow.point":A("native",new Set([...d].map(L))):l;if("geoarrow.geometrycollection"===u&&[...d].some(e=>"GeometryCollection"!==e))throw Error("WKT rows cannot be represented as geoarrow.geometrycollection");let g=(0,s.aJ)(i),p=e.chunks.map(e=>{let o=Array.from(t.dimension?R(e,e=>(function e(t,i){let{geometry:o,dimension:n,children:r}=t;return"GeometryCollection"===o.type?{type:o.type,geometries:(r??[]).map(t=>e(t,i))}:W(o,e=>Array.from(i,t=>e[n.indexOf(t)]??(e.every(Number.isNaN)?NaN:0)))})((0,n.Po)(e,c),i)):R(e,e=>(function e(t,i){return"GeometryCollection"===t.type?{...t,geometries:t.geometries.map(t=>e(t,i))}:W(t,e=>Array.from({length:i},(t,i)=>e[i]??0))})((0,n.SD)(e),g)));return"geoarrow.geometry"===u||"geoarrow.geometrycollection"===u?(0,a.Hp)(o,u,r,i,f):a.oM.build(o,{...r,encoding:u}).chunks[0]});return V(e,{encoding:u,dimension:i,coordinateLayout:o,chunks:p})}function*R(e,t){if("serialized"!==e.kind)throw Error("Serialized column contains native storage");for(let i=0;i<e.length;i++)yield(0,l.yV)(e.validity,i)?t(f.decode(U(e,i))):null}function F(e){if("geoarrow.wkt"===e.encoding)return e;let t=e.chunks.map(t=>{let i=[];for(let o=0;o<t.length;o++){let n=function e(t,i,o,n){let r;if(!(0,l.yV)(t.validity,i))return null;if("geoarrow.geometry"===o){if("dense-union"!==t.kind)return null;let o=(t.offset||0)+i,r=t.children.find(e=>e.typeId===t.typeIds[o]),s=t.valueOffsets[o];return!r||s<0||s>=r.data.length?null:e(r.data,s,r.encoding||(0,l.h3)(r.name),r.dimension||n)}let a=(0,s.Ld)(o);if(!a)return null;let c=n;if("GeometryCollection"===a){if("list"!==t.kind)return null;let o=[],[s,a]=B(t,i);for(let i=s;i<a;i++){let r=e(t.child,i,"geoarrow.geometry",n);r&&(o.push(r.text),"xy"===r.dimension&&(c="xy"))}r=o.length?`(${o.join(", ")})`:"EMPTY"}else{let e=function e(t,i,o,n,r=!1){if(0===o){let e=(0,l.z8)(t,i);if(!e)return null;let o=e.some(Number.isFinite),s=e.map(e=>Number.isFinite(e)?String(e):"NaN").join(" ");return{text:n&&!o?"EMPTY":r?s:`(${s})`,hasCoordinates:o,hasMembers:!0}}if("list"!==t.kind||!(0,l.yV)(t.validity,i))return null;let s=[],a=!1,[c,f]=B(t,i);for(let i=c;i<f;i++){let r=e(t.child,i,o-1,n,!0);r&&(s.push(r.text),a||(a=r.hasCoordinates))}return{text:`(${s.join(", ")})`,hasCoordinates:a,hasMembers:s.length>0}}(t,i,D(o),"MultiPoint"===a);if(!e)return null;r=e.hasCoordinates||"MultiPoint"===a&&e.hasMembers?e.text:"EMPTY"}let f="xy"===c?"":" "+c.slice(2).toUpperCase();return{text:`${a.toUpperCase()}${f} ${r}`,dimension:c}}(t,o,e.encoding,e.dimension);i.push(n?c.encode(n.text):null)}return function(e){let t=0;for(let i of e)t+=i?.byteLength||0;let i=new Uint8Array(t),o=new Int32Array(e.length+1),n=new Uint8Array(Math.ceil(e.length/8)),r=0;for(let t=0;t<e.length;t++){let s=e[t];s&&(i.set(s,r),r+=s.byteLength,n[t>>3]|=1<<(7&t)),o[t+1]=r}return{kind:"serialized",encoding:"utf8",length:e.length,offsets:o,values:i,validity:{values:n}}}(i)});return V(e,{encoding:"geoarrow.wkt",dimension:e.dimension,coordinateLayout:null,chunks:t})}function G(e,t,i,o,n){let r=D(o);if("geoarrow.geometry"===o&&"dense-union"===t.kind){let o=(t.offset||0)+i,r=t.typeIds[o],s=t.children.find(e=>e.typeId===r);if(!s)throw Error("Dense-union row references an unknown child");let a=s.dimension||n;e.withDimension(a,()=>G(e,s.data,t.valueOffsets[o],s.encoding||N(s.name),a));return}if("geoarrow.geometrycollection"===o&&"list"===t.kind){let[o,r]=B(t,i);if(e.beginGeometry("GeometryCollection",r-o),"dense-union"!==t.child.kind)throw Error("GeometryCollection requires dense union child");let s=t.child;for(let t=o;t<r;t++){let i=(s.offset||0)+t,o=s.children.find(e=>e.typeId===s.typeIds[i]);if(o){let t=o.dimension||n;e.withDimension(t,()=>G(e,o.data,s.valueOffsets[i],o.encoding||N(o.name),t))}}return}if("list"!==t.kind&&r>0)throw Error(`Invalid ${o} storage`);let s=(t,i)=>{let o=function(e,t){if("fixed-size-list"===e.kind&&"primitive"===e.child.kind){let i=(e.offset||0)+t,o=[];for(let t=0;t<e.size;t++)o.push(Number(e.child.values[(e.child.offset||0)+(i*e.size+t)*(e.child.stride||1)]));return o}if("struct"===e.kind){let i=(e.offset||0)+t;return["x","y","z","m"].flatMap(t=>{let o=e.children[t];return o?.kind==="primitive"?[Number(o.values[(o.offset||0)+i*(o.stride||1)])]:[]})}return null}(t,i);if(!o)throw Error("Invalid GeoArrow coordinate storage");"xym"===n?e.writeCoordinate(o[0],o[1],void 0,o[2]):"xyzm"===n?e.writeCoordinate(o[0],o[1],o[2],o[3]):e.writeCoordinate(o[0],o[1],o[2])},a=(e,t,i)=>{for(let o=t;o<i;o++)s(e,o)};if("geoarrow.point"===o)e.beginPoint(),s(t,i);else if("geoarrow.linestring"===o||"geoarrow.multipoint"===o){let[n,r]=B(t,i);if("geoarrow.linestring"===o)e.beginLineString(r-n),a(t.child,n,r);else{e.beginMultiPoint(r-n);let i=t.child;for(let t=n;t<r;t++)e.beginPoint(),s(i,t)}}else if("geoarrow.polygon"===o||"geoarrow.multilinestring"===o){let[n,r]=B(t,i),s=t.child;"geoarrow.polygon"===o?e.beginPolygon(r-n):e.beginMultiLineString(r-n);for(let t=n;t<r;t++){let[i,n]=B(s,t),r=s.child;"geoarrow.polygon"===o?e.beginLinearRing(n-i):e.beginLineString(n-i),a(r,i,n)}}else if("geoarrow.multipolygon"===o){let[o,n]=B(t,i),r=t.child;e.beginMultiPolygon(n-o);for(let t=o;t<n;t++){let[i,o]=B(r,t),n=r.child;e.beginPolygon(o-i);for(let t=i;t<o;t++){let[i,o]=B(n,t);e.beginLinearRing(o-i),a(n.child,i,o)}}}}function j(e,t,i,o){if("geoarrow.geometry"!==i||"dense-union"!==e.kind)return o;let n=(e.offset||0)+t,r=e.children.find(t=>t.typeId===e.typeIds[n]);return r?.dimension||o}function B(e,t){let i=(e.offset||0)+t,o="bigint"==typeof(e.offsetBase??0)?Number(e.offsetBase):Number(e.offsetBase??0);return[(0,l.Q0)(e.offsets,i)-o,(0,l.Q0)(e.offsets,i+1)-o]}function D(e){return"geoarrow.point"===e?0:"geoarrow.linestring"===e||"geoarrow.multipoint"===e?1:"geoarrow.polygon"===e||"geoarrow.multilinestring"===e?2:3}function N(e){return`geoarrow.${e.toLowerCase()}`}function W(e,t){return{...e,coordinates:function e(t,i){return 0===t.length?[]:"number"==typeof t[0]?i(t):t.map(t=>e(t,i))}(e.coordinates,t)}}function U(e,t){if(e.views){let i=((e.offset||0)+t)*4,o=e.views[i];if(o<=12){let t=e.views.byteOffset+4*i+4;return new Uint8Array(e.views.buffer,t,o)}let n=e.views[i+2],r=e.views[i+3],s=e.dataBuffers?.[n];if(!s)throw Error(`Serialized view references missing data buffer ${n}`);return s.subarray(r,r+o)}let i=(e.offset||0)+t,o=e.offsetBase??0,n="bigint"==typeof o?Number(o):o,r=(0,l.Q0)(e.offsets,i)-n,s=(0,l.Q0)(e.offsets,i+1)-n;return e.values.subarray(r,s)}function V(e,t){return{...t,spatialReference:e.spatialReference,edges:e.edges,metadata:e.metadata}}},948344(e,t,i){i.d(t,{C0:()=>c,OT:()=>a});var o=i(774319),n=i(68861),r=i(42687),s=i(847186);function a(e){let t=(0,s.O7)(e);if("geoarrow.box"===e.encoding){let t=[];for(let i of e.chunks)for(let e=0;e<i.length;e++){if("struct"!==i.kind||!(0,s.yV)(i.validity,e)){t.push(null);continue}let o=(i.offset||0)+e,n=l(i.children.xmin,o),r=l(i.children.ymin,o),a=l(i.children.xmax,o),c=l(i.children.ymax,o);t.push([n,r,a,c].every(Number.isFinite)?[n,r,a,c]:null)}return t}let i=new Float64Array(t).fill(1/0),o=new Float64Array(t).fill(1/0),n=new Float64Array(t).fill(-1/0),r=new Float64Array(t).fill(-1/0);(0,s.Nu)(e,(e,t)=>{let[s,a]=e;return Number.isFinite(s)&&Number.isFinite(a)&&(i[t]=Math.min(i[t],s),o[t]=Math.min(o[t],a),n[t]=Math.max(n[t],s),r[t]=Math.max(r[t],a)),e});let a=[];for(let e=0;e<t;e++)a.push(Number.isFinite(i[e])?[i[e],o[e],n[e],r[e]]:null);return a}function l(e,t){if("primitive"!==e.kind||!(0,s.yV)(e.validity,t))return NaN;let i=(e.offset||0)+t*(e.stride||1);return Number(e.values[i])}function c(e,t={}){let i="native"!==t.encoding&&t.encoding?t.encoding:t.unionChildren?"geoarrow.geometry":e.encoding;if(t.unionChildren&&"geoarrow.geometry"!==i)throw Error("GeoArrow union children require the geoarrow.geometry output encoding.");let a=t.dimension||e.dimension,l="preserve"!==t.coordinateLayout&&t.coordinateLayout?t.coordinateLayout:e.coordinateLayout,b=t.offsetType||"preserve",P=function(e){for(let t of e.chunks){let e=C(t);if(e)return e}return"int32"}(e);if(!t.unionChildren&&i===e.encoding&&a===e.dimension&&l===e.coordinateLayout&&("preserve"===b||b===P)&&(!t.coordinateType||"preserve"===t.coordinateType))return e;if(f(e,t.limits),e.encoding!==i&&("geoarrow.wkb"===e.encoding||"geoarrow.wkt"===e.encoding))throw Error("Decode serialized GeoArrow before changing its encoding.");if("geoarrow.wkb"===i||"geoarrow.wkt"===i){if(t.dimension||t.coordinateLayout&&"preserve"!==t.coordinateLayout||t.coordinateType&&"preserve"!==t.coordinateType)throw Error("Convert coordinate layout or dimensions before encoding serialized GeoArrow.");let o="geoarrow.wkb"===i?(0,r.R1)(e):(0,r.Dt)(e);return"preserve"===b?o:{...o,chunks:o.chunks.map(e=>w(e,b))}}if("geoarrow.geometry"===e.encoding&&v(i))return function(e,t){let{encoding:i}=t,o=e.chunks.map(o=>{if("dense-union"!==o.kind)throw Error("Expected dense-union storage");let r=t=>{for(let a=0;a<o.length;a++){var n,r;if(!(0,s.yV)(o.validity,a)){t.append(null);continue}let l=(o.offset||0)+a,c=o.children.find(e=>e.typeId===o.typeIds[l]),f=c&&(c.encoding||p(c.name)),d=o.valueOffsets[l];if(!c||!f||!(0,s.yV)(c.data.validity,d)){t.append(null);continue}if(!v(f)||(n=f)!==(r=i)&&("geoarrow.point"!==n||"geoarrow.multipoint"!==r)&&("geoarrow.linestring"!==n||"geoarrow.multilinestring"!==r)&&("geoarrow.polygon"!==n||"geoarrow.multipolygon"!==r))throw Error(`Rows cannot be represented as ${i}`);!function(e,t,i,o,n,r){let s=_(r);if(e.beginGeometry(s,n),"geoarrow.point"===o)m(e,t,i,n);else if("geoarrow.linestring"===o||"geoarrow.multipoint"===o){let[o,s]=x(t,i);"geoarrow.multilinestring"===r&&e.beginRing(s-o);let a=t.child;for(let t=o;t<s;t++)m(e,a,t,n)}else if("geoarrow.polygon"===o||"geoarrow.multilinestring"===o){let[o,s]=x(t,i);"geoarrow.multipolygon"===r&&e.beginPolygon();let a=t.child;for(let t=o;t<s;t++){let[i,o]=x(a,t);e.beginRing(o-i);let r=a.child;for(let t=i;t<o;t++)m(e,r,t,n)}}else{let[o,r]=x(t,i),s=t.child;for(let t=o;t<r;t++){e.beginPolygon();let[i,o]=x(s,t),r=s.child;for(let t=i;t<o;t++){let[i,o]=x(r,t);e.beginRing(o-i);let s=r.child;for(let t=i;t<o;t++)m(e,s,t,n)}}}e.endGeometry()}(t,c.data,d,f,c.dimension||e.dimension,i)}},a=new n.oM({...t,mode:"measure"});r(a);let l=new n.oM({...t,mode:"write",target:a.allocateTarget()});return r(l),l.finish().chunks[0]});return{...e,encoding:i,dimension:t.dimension??e.dimension,coordinateLayout:t.coordinateLayout??"interleaved",chunks:o}}(e,{encoding:i,dimension:a,coordinateLayout:l||"interleaved",coordinateType:"float32"===t.coordinateType?"float32":"float64",offsetType:"preserve"===b?P:b});let L=a!==e.dimension||l!==e.coordinateLayout||t.coordinateType&&"preserve"!==t.coordinateType?function(e,t,i={},n){if(f(e,i.limits),"geoarrow.wkb"===e.encoding||"geoarrow.wkt"===e.encoding)throw Error("Coordinate mapping requires native GeoArrow storage");let r=i.dimension||e.dimension,a=i.coordinateLayout||e.coordinateLayout||"interleaved",l=0,c=e.chunks.map(c=>{let f=function e(t,i,n,r,a,l,c,f=!1,y=!1,m,x){if("geoarrow.geometry"===i&&"dense-union"===t.kind){let i=function(e,t){if("dense-union"!==e.kind)return[];let i=e.children.map(e=>{let i=e.encoding||p(e.name);return Array(u(e.data,h(i))).fill(t)});for(let o=0;o<e.length;o++){if(!(0,s.yV)(e.validity,o))continue;let n=(e.offset||0)+o,r=e.children.findIndex(t=>t.typeId===e.typeIds[n]);if(r<0)continue;let a=e.children[r];!function e(t,i,o,n,r){if("geoarrow.geometry"===i&&"dense-union"===t.kind){let i=(t.offset||0)+o,s=t.children.findIndex(e=>e.typeId===t.typeIds[i]);if(s>=0){let o=t.children[s];e(o.data,o.encoding||p(o.name),t.valueOffsets[i],n,r)}return}if("geoarrow.geometrycollection"===i&&"list"===t.kind){let[i,a]=(0,s.KC)(t,o);if("dense-union"===t.child.kind)for(let o=i;o<a;o++)e(t.child,"geoarrow.geometry",o,n,r);return}d(t,o,h(i),n,r)}(a.data,a.encoding||p(a.name),e.valueOffsets[n],t+o,i[r])}return i}(t,n);return{...t,children:t.children.map((t,o)=>{let s=t.encoding||p(t.name),d=f?r:t.dimension||r,u=y?a:t.coordinateLayout||a;return{...t,data:e(t.data,s,n,d,u,l,c,f,y,d,i[o]),dimension:d,coordinateLayout:u,encoding:s}})}}if("geoarrow.geometrycollection"===i&&"list"===t.kind)return{...t,child:e(t.child,"geoarrow.geometry",n,r,a,l,c,f,y,m,x)};let v=h(i),C=x||function(e,t,i){let o=Array(u(e,t)).fill(i);for(let n=0;n<e.length;n++)(0,s.yV)(e.validity,n)&&d(e,n,t,i+n,o);return o}(t,v,n);return function e(t,i,n,r,a,l,c,f,d){return 0===i?function(e,t,i,n,r,a,l,c){let f=e.length,d=(0,o.aJ)(i),u=Array(f);for(let o=0;o<f;o++){let n=function(e,t){if(!(0,s.yV)(e.validity,t))return null;if("fixed-size-list"===e.kind){let i=(e.offset||0)+t;if("primitive"!==e.child.kind)return null;let o=[];for(let t=0;t<e.size;t++){let n=i*e.size+t;o.push(Number(e.child.values[(e.child.offset||0)+n*(e.child.stride||1)]))}return o}if("struct"===e.kind){let i=(e.offset||0)+t,o=[];for(let t of["x","y","z","m"]){let n=e.children[t];n?.kind==="primitive"&&o.push(Number(n.values[(n.offset||0)+i*(n.stride||1)]))}return o.length>=2?o:null}return null}(e,o),a=n?r(c?function(e,t,i){let o=g(t);return g(i).map(t=>{let i=o.indexOf(t);return i>=0?e[i]??0:0})}(n,c,i):n,l?.[o]??t):Array(d).fill(0);if(a.length!==d)throw Error(`Coordinate mapper returned ${a.length} values; expected ${d}`);u[o]=[...a]}return function(e,t,i,n,r){let s=(0,o.aJ)(t);if("interleaved"===i){let t=new n(e.length*s);for(let i=0;i<e.length;i++)t.set(e[i],i*s);return{kind:"fixed-size-list",length:e.length,size:s,child:{kind:"primitive",length:t.length,values:t},validity:r}}let a={x:{kind:"primitive",length:e.length,values:new n(e.length)},y:{kind:"primitive",length:e.length,values:new n(e.length)}},l=g(t);for(let t=2;t<l.length;t++)a[l[t]]={kind:"primitive",length:e.length,values:new n(e.length)};for(let t=0;t<e.length;t++){let i=e[t];for(let e=0;e<l.length;e++){let o=a[l[e]];"primitive"===o.kind&&(o.values[t]=i[e])}}return{kind:"struct",length:e.length,children:a,validity:r}}(u,i,n,function(e,t){if("float32"===t)return Float32Array;if("float64"===t)return Float64Array;if("fixed-size-list"===e.kind&&"primitive"===e.child.kind)return e.child.values instanceof Float32Array?Float32Array:Float64Array;if("struct"===e.kind){let t=e.children.x;if(t?.kind==="primitive"&&t.values instanceof Float32Array)return Float32Array}return Float64Array}(e,a),e.validity)}(t,n,r,a,l,c,f,d):"list"!==t.kind?t:{...t,child:e(t.child,i-1,n,r,a,l,c,f,d)}}(t,v,n,r,a,l,c,C,m)}(c,e.encoding,l,r,a,t,i.coordinateType||"preserve",void 0!==i.dimension,void 0!==i.coordinateLayout,n);return l+=c.length,f});return{...e,dimension:r,coordinateLayout:a,chunks:c}}(e,e=>e,{dimension:t.dimension,coordinateLayout:"preserve"===t.coordinateLayout?void 0:t.coordinateLayout,coordinateType:t.coordinateType,limits:t.limits},e.dimension):e,z="preserve"===b?L:{...L,chunks:L.chunks.map(e=>w(e,b))};if(t.unionChildren){!function(e){let t=new Set,i=new Set;if(!e.length)throw Error("Declare at least one GeoArrow union child.");for(let o of e){let e=`${o.encoding}/${o.dimension}`;if(0!==o.data.length||!o.encoding||!o.dimension||!o.coordinateLayout||!Number.isInteger(o.typeId)||o.typeId<0||o.typeId>127||t.has(o.typeId)||i.has(e))throw Error("GeoArrow union targets require unique typed empty geometry children.");t.add(o.typeId),i.add(e)}}(t.unionChildren);let e=y(z);return{...e,chunks:e.chunks.map(i=>(function(e,t,i){if("dense-union"!==e.kind)throw Error("Expected dense-union storage.");let o=[...i],n=new Map;for(let r of e.children){let e=r.encoding||p(r.name),s=r.dimension??t.dimension,a=i.findIndex(t=>t.encoding===e&&t.dimension===s);if(a<0){if(0===r.data.length)continue;throw Error(`GeoArrow union target does not declare ${e} ${s}.`)}let l=i[a];if(n.set(r.typeId,l.typeId),0!==r.data.length){if(o[a]!==l||(r.coordinateLayout??t.coordinateLayout)!==l.coordinateLayout||!function e(t,i){switch(t.kind){case"primitive":return"primitive"===i.kind&&t.values.constructor===i.values.constructor;case"fixed-size-list":return"fixed-size-list"===i.kind&&t.size===i.size&&e(t.child,i.child);case"list":return"list"===i.kind&&t.offsets.constructor===i.offsets.constructor&&e(t.child,i.child);case"struct":{if("struct"!==i.kind)return!1;let o=Object.keys(t.children),n=Object.keys(i.children);return o.length===n.length&&o.every((o,r)=>o===n[r]&&e(t.children[o],i.children[o]))}case"dense-union":return"dense-union"===i.kind&&t.children.length===i.children.length&&t.children.every((t,o)=>{let n=i.children[o];return t.name===n.name&&t.typeId===n.typeId&&t.encoding===n.encoding&&t.dimension===n.dimension&&e(t.data,n.data)});default:return!1}}(r.data,l.data))throw Error(`GeoArrow union child storage does not match the target for ${e} ${s}.`);o[a]={...l,data:r.data}}}if([...n].every(([e,t])=>e===t))return{...e,children:o};let r=e.offset??0,a=e.typeIds.slice();for(let t=r;t<r+e.length;t++){let i=n.get(e.typeIds[t]);if(void 0===i){if(!(0,s.yV)(e.validity,t-r))continue;throw Error(`Unknown GeoArrow union type ID ${e.typeIds[t]}`)}a[t]=i}return{...e,children:o,typeIds:a}})(i,e,t.unionChildren))}}if(i===e.encoding)return z;if("geoarrow.geometry"===i)return y(z);let I=function(e,t,i){let o=e.encoding;if(("geoarrow.point"!==o||"geoarrow.multipoint"!==t)&&("geoarrow.linestring"!==o||"geoarrow.multilinestring"!==t)&&("geoarrow.polygon"!==o||"geoarrow.multipolygon"!==t))return null;let n=e.chunks.map(e=>{let t=new("int64"===i||"preserve"===i&&"int64"===C(e)?BigInt64Array:Int32Array)(e.length+1);for(let i=0;i<=e.length;i++)t instanceof BigInt64Array?t[i]=BigInt(i):t[i]=i;return{kind:"list",length:e.length,offsets:t,child:e,validity:e.validity}});return{...e,encoding:t,chunks:n}}(z,i,b);if(I)return I;throw Error(`Rows cannot be represented as ${i}`)}function f(e,t={}){let i=(0,s.O7)(e);if(i>(t.maximumRows??1/0))throw Error(`GeoArrow row count ${i} exceeds maximumRows`);if(e.chunks.length>(t.maximumChunks??1/0))throw Error(`GeoArrow chunk count ${e.chunks.length} exceeds maximumChunks`);let n=(0,s.cQ)(e);if(n>(t.maximumCoordinates??1/0))throw Error(`GeoArrow coordinate count ${n} exceeds maximumCoordinates`);if(void 0!==t.maximumNestingDepth){let i=Math.max(0,...e.chunks.map(function e(t){switch(t.kind){case"list":case"fixed-size-list":return 1+e(t.child);case"struct":return 1+Math.max(0,...Object.values(t.children).map(e));case"dense-union":return 1+Math.max(0,...t.children.map(t=>e(t.data)));default:return 1}}));if(i>t.maximumNestingDepth)throw Error(`GeoArrow nesting depth ${i} exceeds maximumNestingDepth`)}if(void 0!==t.maximumOutputBytes){let i=n*(0,o.aJ)(e.dimension)*8;if(i>t.maximumOutputBytes)throw Error(`GeoArrow estimated output ${i} exceeds maximumOutputBytes`)}}function d(e,t,i,o,n){if(0===i){t>=0&&t<n.length&&(n[t]=o);return}if("list"!==e.kind)return;let[r,a]=(0,s.KC)(e,t);for(let t=r;t<a;t++)d(e.child,t,i-1,o,n)}function u(e,t){let i=e;for(let e=0;e<t;e++){if("list"!==i.kind)return 0;i=i.child}return i.length}function g(e){switch(e){case"xy":return["x","y"];case"xyz":return["x","y","z"];case"xym":return["x","y","m"];case"xyzm":return["x","y","z","m"]}}function p(e){let t=e.replace(/[^a-z]/gi,"").toLowerCase(),i=`geoarrow.${t}`;if("geoarrow.point"===i||"geoarrow.linestring"===i||"geoarrow.polygon"===i||"geoarrow.multipoint"===i||"geoarrow.multilinestring"===i||"geoarrow.multipolygon"===i||"geoarrow.geometrycollection"===i)return i;throw Error(`Unknown GeoArrow dense-union child ${e}`)}function h(e){switch(e){case"geoarrow.point":default:return 0;case"geoarrow.linestring":case"geoarrow.multipoint":return 1;case"geoarrow.polygon":case"geoarrow.multilinestring":return 2;case"geoarrow.multipolygon":return 3}}function y(e){if("geoarrow.geometry"===e.encoding)return e;let t=e.chunks.map(t=>{var i,o;let n,r,s=(i=e.encoding,o=e.dimension,n=["point","linestring","polygon","multipoint","multilinestring","multipolygon","geometrycollection"].indexOf(i.replace("geoarrow.","")),r=["xy","xyz","xym","xyzm"].indexOf(o),n<0||r<0?1:4*n+r+1),a=new Int8Array(t.length);a.fill(s);let l=new Int32Array(t.length);for(let e=0;e<t.length;e++)l[e]=e;return{kind:"dense-union",length:t.length,typeIds:a,valueOffsets:l,children:[{name:_(e.encoding),typeId:s,encoding:e.encoding,dimension:e.dimension,coordinateLayout:e.coordinateLayout,data:t}]}});return{...e,encoding:"geoarrow.geometry",chunks:t}}function m(e,t,i,o){if("fixed-size-list"===t.kind&&"primitive"===t.child.kind){let n=(t.offset||0)+i,r=t.child.stride||1,s=(t.child.offset||0)+n*t.size*r,a=Number(t.child.values[s]),l=Number(t.child.values[s+r]),c=t.size>2?Number(t.child.values[s+2*r]):void 0,f=t.size>3?Number(t.child.values[s+3*r]):void 0;e.writeCoordinateFromDimension(a,l,"xyz"===o||"xyzm"===o?c:void 0,"xym"===o?c:f,o);return}if("struct"===t.kind){let n=(t.offset||0)+i,r=e=>{let i=t.children[e];return i?.kind==="primitive"?Number(i.values[(i.offset||0)+n*(i.stride||1)]):void 0};e.writeCoordinateFromDimension(r("x"),r("y"),r("z"),r("m"),o);return}throw Error("Invalid GeoArrow coordinate storage")}function x(e,t){if("list"!==e.kind)throw Error("Invalid GeoArrow list storage");return(0,s.KC)(e,t)}function v(e){return"geoarrow.point"===e||"geoarrow.linestring"===e||"geoarrow.polygon"===e||"geoarrow.multipoint"===e||"geoarrow.multilinestring"===e||"geoarrow.multipolygon"===e}function C(e){switch(e.kind){case"list":case"serialized":return e.offsets instanceof BigInt64Array?"int64":"int32";case"fixed-size-list":return C(e.child);case"struct":for(let t of Object.values(e.children)){let e=C(t);if(e)return e}return null;case"dense-union":for(let t of e.children){let e=C(t.data);if(e)return e}return null;default:return null}}function w(e,t){let i=(e,i)=>{if("int64"===t){let t=new BigInt64Array(e.length);for(let i=0;i<e.length;i++)t[i]=BigInt(e[i]);return{offsets:t,...void 0===i?{}:{offsetBase:i}}}let o=new Int32Array(e.length),n=BigInt(i??0);for(let t=0;t<e.length;t++){let i=BigInt(e[t])-n;if(i<-2147483648n||i>2147483647n)throw Error("GeoArrow offset cannot be represented as Int32");o[t]=Number(i)}return{offsets:o,offsetBase:0}};switch(e.kind){case"list":if(e.offsets instanceof("int64"===t?BigInt64Array:Int32Array))return{...e,child:w(e.child,t)};return{...e,...i(e.offsets,e.offsetBase),child:w(e.child,t)};case"serialized":if(e.offsets instanceof("int64"===t?BigInt64Array:Int32Array))return e;return{...e,...i(e.offsets,e.offsetBase)};case"fixed-size-list":return{...e,child:w(e.child,t)};case"struct":return{...e,children:Object.fromEntries(Object.entries(e.children).map(([e,i])=>[e,w(i,t)]))};case"dense-union":return{...e,children:e.children.map(e=>({...e,data:w(e.data,t)}))};default:return e}}function _(e){return(0,o.Ld)(e)||e.replace("geoarrow.","")}},338470(e,t,i){i.d(t,{U:()=>n});let o={Point:1,LineString:2,Polygon:3,MultiPoint:4,MultiLineString:5,MultiPolygon:6,GeometryCollection:7};class n{constructor(e){if(this.mode=e.mode,this.dimension=e.dimension??"xy",this.littleEndian="big-endian"!==e.byteOrder,this.srid=e.srid,this.transform=e.transform,function(e){if(void 0!==e&&(!Number.isSafeInteger(e)||e<0||e>0xffffffff))throw Error("WKBBuilder srid must be an unsigned 32-bit integer")}(this.srid),"write"===e.mode){var t;let i=ArrayBuffer.isView(t=e.target)?new DataView(t.buffer,t.byteOffset,t.byteLength):new DataView(t),o=e.byteOffset??0;if(!Number.isSafeInteger(o)||o<0||o>i.byteLength)throw Error("WKBBuilder byteOffset is outside the target");this.dataView=i,this.startByteOffset=o,this.endByteOffset=i.byteLength,this.byteOffset=o}else this.dataView=null,this.startByteOffset=0,this.endByteOffset=1/0,this.byteOffset=0}beginGeometry(e,t){switch(e){case"Point":this.beginPoint();break;case"LineString":this.beginLineString(t??0);break;case"Polygon":this.beginPolygon(t??0);break;case"MultiPoint":this.beginMultiPoint(t??0);break;case"MultiLineString":this.beginMultiLineString(t??0);break;case"MultiPolygon":this.beginMultiPolygon(t??0);break;case"GeometryCollection":this.writeHeader("GeometryCollection"),this.writeUint32(t??0)}}beginPoint(){this.writeHeader("Point")}beginLineString(e){this.writeHeader("LineString"),this.writeUint32(e)}beginPolygon(e){this.writeHeader("Polygon"),this.writeUint32(e)}beginLinearRing(e){this.writeUint32(e)}beginMultiPoint(e){this.writeHeader("MultiPoint"),this.writeUint32(e)}beginMultiLineString(e){this.writeHeader("MultiLineString"),this.writeUint32(e)}beginMultiPolygon(e){this.writeHeader("MultiPolygon"),this.writeUint32(e)}writeCoordinate(e,t,i,o){var n;let r=function(e,t,i,o,n){switch(e){case"xy":return[t,i];case"xyz":return[t,i,o??NaN];case"xym":return[t,i,n??NaN];case"xyzm":return[t,i,o??NaN,n??NaN]}}(this.dimension,e,t,i,o);this.transform&&(r=this.transform(r,this.dimension));let s="xy"===(n=this.dimension)?2:"xyzm"===n?4:3;for(let e=0;e<s;e++)this.writeFloat64(r[e]??NaN)}withDimension(e,t){let i=this.dimension;this.dimension=e;try{return t()}finally{this.dimension=i}}finishGeometry(){return this.byteOffset-this.startByteOffset}static measureGeometryArray(e,t={}){let i=new Int32Array(e.length+1);for(let o=0;o<e.length;o++){let r=e[o],s=r?function(e,t){let i=new n({...t,mode:"measure"});return e(i),i.finishGeometry()}(r,{...t,dimension:t.dimensionResolver?.(o)??t.dimension}):0,a=i[o]+s;if(a>0x7fffffff)throw Error("WKB geometry array exceeds Int32 offsets");i[o+1]=a}return i}static writeGeometryArray(e,t,i,o={}){if(t.length!==e.length+1)throw Error("WKB valueOffsets length must equal geometry count plus one");for(let e=0;e<t.length;e++)if(!Number.isInteger(t[e])||t[e]<0||e>0&&t[e]<t[e-1])throw Error("WKB valueOffsets must be nonnegative and nondecreasing");if(t[t.length-1]>i.byteLength)throw Error("WKB values buffer is smaller than its final offset");for(let r=0;r<e.length;r++){let s=e[r];if(!s)continue;let a=new n({...o,mode:"write",target:i,byteOffset:t[r],dimension:o.dimensionResolver?.(r)??o.dimension});s(a);let l=a.finishGeometry();if(t[r]+l!==t[r+1])throw Error("WKB measure and write passes produced different byte lengths")}return i}static buildGeometryArray(e,t={}){let i=n.measureGeometryArray(e,t),o=new Uint8Array(i[i.length-1]);n.writeGeometryArray(e,i,o,t);let{nullBitmap:r,nullCount:s}=function(e){let t=new Uint8Array(Math.ceil(e.length/8)),i=0;for(let o=0;o<e.length;o++)e[o]?t[o>>3]|=1<<(7&o):i++;return{nullBitmap:t,nullCount:i}}(e);return{valueOffsets:i,values:o,...s>0?{nullBitmap:r}:{},nullCount:s}}writeHeader(e){var t,i,n;let r;this.writeUint8(+!!this.littleEndian),this.writeUint32((t=e,i=this.dimension,n=void 0!==this.srid,r=o[t],n?(r|("xyz"===i?0x80000000:"xym"===i?0x40000000:0xc0000000*("xyzm"===i))|0x20000000)>>>0:r+("xyz"===i?1e3:"xym"===i?2e3:3e3*("xyzm"===i)))),void 0!==this.srid&&this.writeUint32(this.srid)}writeUint8(e){this.ensureSize(1),this.dataView?.setUint8(this.byteOffset,e),this.byteOffset++}writeUint32(e){if(!Number.isSafeInteger(e)||e<0||e>0xffffffff)throw Error("WKB count must be an unsigned 32-bit integer");this.ensureSize(4),this.dataView?.setUint32(this.byteOffset,e,this.littleEndian),this.byteOffset+=4}writeFloat64(e){this.ensureSize(8),this.dataView?.setFloat64(this.byteOffset,e,this.littleEndian),this.byteOffset+=8}ensureSize(e){if(this.byteOffset+e>this.endByteOffset)throw Error("WKBBuilder target buffer overflow")}}}}]);