import {T} from './graphics.js'

// Exterior panes use the same motel strip as the opposite side of the
// highway. Sample it along the reflected eye ray at the far curb.
export function storefront(tex){
 const uniforms={strip:{value:tex.roadside},clock:{value:0}}
 return new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   vertexShader:`
    varying vec3 point;
    void main(){
      vec4 pos=modelMatrix*vec4(position,1.);
      point=pos.xyz;
      gl_Position=projectionMatrix*viewMatrix*pos;
    }`,
   fragmentShader:`
    uniform sampler2D strip;
    uniform float clock;
    varying vec3 point;
    float hash(vec2 v){
      vec3 q=fract(v.xyx*vec3(.1077,.1007,.0981));
      q+=dot(q,q.zyx+31.6);
      return fract((q.x+q.z)*q.y);
    }
    void main(){
      vec3 view=normalize(cameraPosition-point);
      vec2 st=point.xy*vec2(48.,11.);
      float speed=hash(vec2(floor(st.x),37.));
      st.y+=clock*(.27+speed*1.04);
      vec2 grid=floor(st);
      vec2 offset=fract(st)-.5;
      float n=hash(grid);
      offset.x+=.69*(n-.5);
      vec2 tip=vec2(offset.x,offset.y*3.6);
      float r=length(tip);
      float mixNear=1.-smoothstep(4.,14.,distance(cameraPosition,point));
      float drop=(1.-smoothstep(.015,.22,r))*smoothstep(.3,.79,n)*mixNear;
      float trail=(1.-smoothstep(.006,.041,abs(offset.x)))*smoothstep(0.,.11,offset.y)*(1.-smoothstep(.12,.49,offset.y))*step(.8,n)*mixNear;
      vec2 far=point.xy-49.*view.xy/max(.25,abs(view.z));
      vec2 uv=vec2(.235-far.x*.0102,.196+far.y*.053)+tip*drop*.18+trail*.006;
      vec3 world=texture2D(strip,vec2(uv.x,clamp(uv.y,.02,.91))).rgb;
      float fade=smoothstep(-.24,.13,uv.y)*(1.-smoothstep(.68,.91,uv.y));
      float rim=pow(1.-abs(view.z),3.);
      vec3 tint=vec3(.044,.13,.166);
      vec3 c=tint+world*(1.39+rim)*fade*step(.0,view.z);
      c+=vec3(.56,.81,.98)*(.58*drop+.15*trail);
      float alpha=mix(.17,.32,step(.0,view.z))+.38*rim+.23*drop;
      gl_FragColor=vec4(c,alpha);
      #include <colorspace_fragment>
    }`
 })
}
