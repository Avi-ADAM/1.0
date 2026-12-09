<script>
    //https://res.cloudinary.com/barb1/image/upload/v1676238523/%D7%A4%D7%AA%D7%A6%D7%95%D7%92%D7%94%D7%9C%D7%95%D7%A4%D7%A4%D7%99%D7%95%D7%9F_kkymez.glb
	import {  useTask } from '@threlte/core'
import { onMount } from 'svelte';
import Glttf from './11.svelte'
import Withlev from './withlev.svelte'
import Rikma from './story/Rikma.svelte'
import Fruit from './story/Fruit.svelte'
import { T } from '@threlte/core'
import { sceneAnimates, motionSpeed } from '$lib/stores/motion.js'
let s = $state(true)
onMount(()=>{
  // Someone who arrives with motion already quietened (paused by choice, an OS
  // `prefers-reduced-motion`, or the professional theme) should meet the scene
  // already composed rather than watch a frozen entrance: skip straight to the
  // settled state instead of playing the fly-in.
  if (!$sceneAnimates) {
    s = false;
    return;
  }
  s = true;
  const id = setTimeout(function () {
    s = false;
  }, 4300);
  return () => clearTimeout(id);
})


  /**
   * @typedef {Object} Props
   * @property {number} [ss]
   * @property {boolean} [fi]
   * @property {boolean} [hover]
   * @property {boolean} [scrolli]
   * @property {() => void} [onSubmit] - Callback for when the component submits.
   * @property {any} [scrollProgress]
   * @property {any} [logoShiftX]
   * @property {any} [size]
   */

  /** @type {Props} */
  let {
    onSubmit,
    ss = $bindable(0),
    fi = false,
    hover = false,
    scrolli = false,
    scrollProgress = 0,
    // הזזה אופקית (יחידות three) של הגילוי הסופי אל החצי הפנוי של המסך —
    // בדסקטופ פאנל התוכן מכסה חצי מסך, ובלעדיה חלק מהלוגו נשאר מתחתיו.
    logoShiftX = 0,
    size = {w:0,h:0}
  } = $props();

let rotationt = $state(0)
let poz = $state({z:0, y:0, x:0});

// ===== סיפור הגלילה: מינימלי → עולם ומטבעות → הגילוי "1💗1" =====
// כדור-הארץ מגיע מ-withlev.glb (11MB, כבר בשימוש באתר). אין צורך בגלובוס
// ה-GLB הכבד (static/3d/כדור.glb ~45MB).
const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => x * x * (3 - 2 * x)

// מערכה 1 — פתיחה מינימליסטית: אין לוגו ואין גלובוס, רק נקודות בודדות
// שנסחפות לאט (Rikma). כל השאר נכנס בהמשך הגלילה.

// מערכה 2 — כדור-הארץ/הלב (withlev.glb) צומח יחד עם הרשת העולמית והמטבעות,
// ונסוג לקראת הסוף כדי לפנות את הבמה לגילוי.
let heartGrow = $derived(smooth(clamp01((scrollProgress - 0.12) / 0.3)))
let heartRecede = $derived(smooth(clamp01((scrollProgress - 0.6) / 0.28)))
let heartScale = $derived(3.9 * heartGrow * (1 - 0.94 * heartRecede))
let heartVisible = $derived(heartScale > 0.02)

// מערכה 3 — הגילוי: "1💗1" הוורוד עולה מהעומק אל המרכז בסוף הגלילה
let logoReveal = $derived(smooth(clamp01((scrollProgress - 0.68) / 0.28)))
let logoVisible = $derived(logoReveal > 0.01)
// בסוף הגלילה ה-wrapper של הקנבס כבר מוגדל (scale 1.1) ומוסט מעלה (‎-5%‎),
// לכן הלוגו נעצר על ~0.85 ויורד מעט — אחרת הוא נחתך מחוץ למסך.
let logoScale = $derived(0.12 + 0.73 * logoReveal)
let logoLift = $derived((1 - logoReveal) * 1.8 - 0.4 * logoReveal)
let logoZ = $derived(-(1 - logoReveal) * 4)
let heartRef = $state()
let heartSpin = 0

let up = $state(true)
 useTask((delta) => {
    // 0 while paused, easing toward a slow drift once the visitor has been
    // still. The ambient loops below are frame-stepped rather than delta-based,
    // so the multiplier scales their step directly.
    const speed = motionSpeed()
    if (heartRef) {
      heartSpin += delta * 0.25 * speed
      heartRef.rotation.y = heartSpin
    }
    if (s == false){
      ss =0
    if(poz.y < 2.5 && up == false){
	poz.y += 0.01 * speed
} else if(poz.y > -2.5){
	up = true
	poz.y -= 0.01 * speed
} else{
	up = false
    poz.y = -2.49
}

  if(isHovering == false){
	rotationt += 0.01 * speed
  } else{
    rotationt = 0

  }
}else{
    if(poz.y != 0){
    poz.y -= 0.09
    ss += 0.001
    }else{
    poz.y = 10
    ss = -2
    }
}
  })
  /*
setInterval(() => {
	console.log("shalom",$poz)

  rotationt += 0.002
  if($poz.y < 1 && boll == false){
	poz.set({z:0,y:$poz.y+0.5, x:0})
  } else if ($poz.y > 0){
	boll = true
	poz.set({z:0, y:$poz.y-1, x:0 })
  } else {
	boll = false
	poz.set({z:0, y:$poz.y+0.5, x:0})
  }

  if (boll == false){
  poz.set({z: 2, y:1, x:2})
  } else{
    poz.set({z: 0, y:-1, x:0})

  }

}, 1000);*/
//	const { scene } = useThrelte()
//	scene.background = new Color(0xeae8e2)
function sub (){
    console.log("click")
    onSubmit?.()
}
let isHovering = false, isPointerDown = false

</script>
<!----
<PerspectiveCamera position={{ x: 600, y: 200, z: 600 }} near={10} far={10000}>
	<OrbitControls autoRotate autoRotateSpeed={0.2} enableDamping target={{ y: -75, x: -60 }} />
</PerspectiveCamera>

<AmbientLight />
<DirectionalLight position={{ y: 10, z: 5, x: 5 }} />
<Environment path="/hdr/" files="shanghai_riverside_1k.hdr" />



<PerspectiveCamera position={{ x:0, y:0 , z:25}} fov={24}>
</PerspectiveCamera>-->

<!--
{#if gltf}
  <T
    is={ref}
    {...$$restProps}
  >
    <T.Group name="Scene">
      <T.Group
        name="Stacy"
        rotation={[Math.PI / 2, 0, 0]}
        scale={0.01}
      >
        <T is={gltf.nodes.mixamorigHips} />
        <T.SkinnedMesh
          name="stacy"
          material={gltf.materials}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
        />
      </T.Group>
    </T.Group>
    <slot {ref} />
  </T>
{/if}


<GLTF rotation={{y:poz.y/50,z:-(poz.y/50),x:-(poz.y/40)}} position={{x:((-(poz.y/10))-3),z:-(poz.y/4)}} scale={13} url="3d/ehad.glb"/>
<GLTF rotation={{y:-(poz.y/50),z:(poz.y/50),x:(poz.y/40)}} position={{x:(poz.y/10)+3,z:(poz.y/4)}} scale={13} url="3d/אחת.glb"/>
<GLTF position={{y:poz.y/5, x:poz.y/4}} rotation={{x:poz.y*4,y:poz.y*4}} scale={(poz.y/8)+13} url="3d/לבבה.glb"/>

<GLTF position={{y:poz.y/5 -1.2, x:poz.y/4}} rotation={{y:0.3,x:poz.y/15}} scale={6} url="3d/11.glb"/>
-->
<T.AmbientLight  />
<T.AmbientLight    intensity={0.61} />

<T.AmbientLight    intensity={1} rotation={345}/>

<T.AmbientLight  intensity={1} />


<T.SpotLight position={poz} intensity={1 + scrollProgress * 1.5} />

<T.DirectionalLight  intensity={0.81} position={{ y: -20, z: -5, x: 5 }} />
<T.DirectionalLight  intensity={0.91} position={{ y: 10, z: 10 }} />
<T.PointLight
  intensity={12 * heartGrow * (1 - 0.6 * heartRecede) + 5 * logoReveal}
  position={[0, 0.2, 2.5]}
  color="#ffd27a"
/>

<!-- מערכה 3: הגילוי — הלוגו "1💗1" עולה מהעומק בסוף הגלילה.
     נשאר מותקן (mounted) כל הזמן כדי שה-GLB ייטען מראש עם מסך הטעינה,
     ורק מוסתר עד רגע הגילוי. -->
<T.Group
  visible={logoVisible}
  scale={logoScale}
  position.x={logoShiftX * logoReveal}
  position.y={logoLift}
  position.z={logoZ}
>
  <Glttf {poz} s={ss} {fi} {hover} {scrolli}/>
</T.Group>

<!-- מערכה 2: לב-הליבה (withlev.glb) שהרקמה מתלכדת סביבו -->
{#if heartVisible}
  <Withlev
    bind:ref={heartRef}
    scale={heartScale}
    position={[0, 0.2, -0.4]}
  />
{/if}

<!-- הרקמה: נקודות בודדות → רשת בצורת לב → כדור-עולם -->
<Rikma {scrollProgress} />

<!-- הפרי המשותף: מטבעות-זהב שזורמים מהמרכז אל השותפים -->
<Fruit {scrollProgress} />
