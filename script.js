const canvas=document.getElementById("gameCanvas");
const ctx=canvas.getContext("2d");

const distanceEl=document.getElementById("distance");
const coinsEl=document.getElementById("coins");
const fuelBar=document.getElementById("fuelBar");
const fuelText=document.getElementById("fuelText");

const message=document.getElementById("message");
const gameOver=document.getElementById("gameOver");
const finalDistance=document.getElementById("finalDistance");
const finalCoins=document.getElementById("finalCoins");

const startBtn=document.getElementById("startBtn");
const restartBtn=document.getElementById("restartBtn");

let W,H;
let running=false;
let gameStarted=false;
let lastTime=0;

let cameraX=0;
let distance=0;
let coinCount=0;
let fuel=100;

const keys={
left:false,
right:false
};

const world={
points:[],
coins:[],
fuelCans:[]
};

const car={
x:150,
y:300,
vx:0,
vy:0,
angle:0,
angularVelocity:0,
width:82,
height:35,
wheelRadius:15,
wheelBase:55,
grounded:false
};

function resize(){
W=canvas.width=window.innerWidth*devicePixelRatio;
H=canvas.height=window.innerHeight*devicePixelRatio;
canvas.style.width=window.innerWidth+"px";
canvas.style.height=window.innerHeight+"px";
ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
W=window.innerWidth;
H=window.innerHeight;
}

window.addEventListener("resize",resize);
resize();

function groundY(x){
if(world.points.length<2)return H*.72;

let i=Math.floor(x/70);
if(i<0)i=0;

if(i>=world.points.length-1){
generateTerrain(i+15);
}

let p1=world.points[i];
let p2=world.points[i+1];
let t=(x-p1.x)/(p2.x-p1.x);

return p1.y+(p2.y-p1.y)*t;
}

function generateTerrain(count=100){
let start=world.points.length;

if(start===0){
for(let i=0;i<count;i++){
let x=i*70;
let y=H*.68+Math.sin(i*.7)*55+Math.sin(i*.23)*45;
world.points.push({x,y});
}
return;
}

for(let i=start;i<start+count;i++){
let x=i*70;
let prev=world.points[i-1].y;
let wave=Math.sin(i*.72)*45+Math.sin(i*.19)*50;
let y=H*.68+wave;
y=prev*.35+y*.65;
y=Math.max(H*.42,Math.min(H*.84,y));
world.points.push({x,y});

if(i%4===0){
world.coins.push({
x:x+20,
y:y-75-Math.random()*25,
taken:false
});
}

if(i%18===0){
world.fuelCans.push({
x:x+20,
y:y-55,
taken:false
});
}
}
}

function resetGame(){
world.points=[];
world.coins=[];
world.fuelCans=[];

generateTerrain(150);

car.x=150;
car.y=groundY(car.x)-car.height/2-5;
car.vx=0;
car.vy=0;
car.angle=0;
car.angularVelocity=0;

cameraX=0;
distance=0;
coinCount=0;
fuel=100;

distanceEl.textContent="0 m";
coinsEl.textContent="0";
fuelBar.style.width="100%";
fuelText.textContent="100%";
}

function startGame(){
resetGame();
message.classList.add("hidden");
gameOver.classList.add("hidden");
running=true;
gameStarted=true;
lastTime=performance.now();
requestAnimationFrame(loop);
}

function endGame(title="CRASH!"){
running=false;
document.getElementById("gameOverTitle").textContent=title;
finalDistance.textContent=Math.floor(distance)+" m";
finalCoins.textContent=coinCount;
gameOver.classList.remove("hidden");
}

function terrainAngle(x){
let a=groundY(x-15);
let b=groundY(x+15);
return Math.atan2(b-a,30);
}

function update(dt){
const gravity=1200;

let throttle=keys.right;
let brake=keys.left;

if(throttle&&fuel>0){
car.vx+=650*dt;
fuel-=7*dt;
}

if(brake){
car.vx-=400*dt;
car.angularVelocity-=1.8*dt;
}

car.vx*=Math.pow(.985,dt*60);
car.vx=Math.max(-180,Math.min(600,car.vx));

car.vy+=gravity*dt;

car.x+=car.vx*dt;
car.y+=car.vy*dt;

let rearX=car.x-car.wheelBase/2;
let frontX=car.x+car.wheelBase/2;

let rearGround=groundY(rearX);
let frontGround=groundY(frontX);

let slope=terrainAngle(car.x);

let wheelY=Math.max(
groundY(rearX),
groundY(frontX)
);

let carBottom=car.y+car.height/2;

if(carBottom>=wheelY-3){
car.grounded=true;
car.y=wheelY-car.height/2-7;
car.vy=0;

let targetAngle=slope;
let diff=targetAngle-car.angle;

car.angularVelocity+=diff*16*dt;
car.angularVelocity*=Math.pow(.88,dt*60);
car.angle+=car.angularVelocity*dt;

if(Math.abs(car.angle)>Math.PI*.58){
endGame("YOU FLIPPED!");
return;
}
}else{
car.grounded=false;
car.angle+=car.angularVelocity*dt;
}

if(car.x<60){
car.x=60;
car.vx=0;
}

cameraX+=(car.x-W*.32-cameraX)*Math.min(1,dt*5);

distance=Math.max(0,(car.x-150)/10);

for(const coin of world.coins){
if(!coin.taken){
let dx=car.x-coin.x;
let dy=car.y-coin.y;

if(Math.sqrt(dx*dx+dy*dy)<38){
coin.taken=true;
coinCount++;
}
}
}

for(const can of world.fuelCans){
if(!can.taken){
let dx=car.x-can.x;
let dy=car.y-can.y;

if(Math.sqrt(dx*dx+dy*dy)<42){
can.taken=true;
fuel=Math.min(100,fuel+30);
}
}
}

if(fuel<=0){
fuel=0;
if(Math.abs(car.vx)<25){
endGame("OUT OF FUEL");
return;
}
}

distanceEl.textContent=Math.floor(distance)+" m";
coinsEl.textContent=coinCount;

fuelBar.style.width=fuel+"%";
fuelText.textContent=Math.floor(fuel)+"%";

if(fuel<25){
fuelBar.style.background="#ff4040";
}else{
fuelBar.style.background="#48df62";
}

if(car.y>H+200){
endGame("CRASH!");
}
}

function drawSky(){
let gradient=ctx.createLinearGradient(0,0,0,H);
gradient.addColorStop(0,"#4db9f5");
gradient.addColorStop(.55,"#a8e5ff");
gradient.addColorStop(1,"#e9f8ff");

ctx.fillStyle=gradient;
ctx.fillRect(0,0,W,H);

let sx=300-cameraX*.08;
let sy=100;

ctx.beginPath();
ctx.arc(sx,sy,48,0,Math.PI*2);
ctx.fillStyle="#ffe66b";
ctx.fill();

ctx.beginPath();
ctx.arc(sx,sy,65,0,Math.PI*2);
ctx.fillStyle="rgba(255,230,107,.15)";
ctx.fill();
}

function drawMountains(){
drawMountainLayer(.12,H*.59,100,"#9bc4c4");
drawMountainLayer(.22,H*.66,130,"#6d9c8f");
}

function drawMountainLayer(speed,base,height,color){
ctx.beginPath();
ctx.moveTo(0,H);

let offset=-cameraX*speed;

for(let x=-200;x<W+300;x+=80){
let px=x+offset;
let y=base-height*(.35+.65*Math.sin((x+200)*.012));
ctx.lineTo(x,y);
}

ctx.lineTo(W,H);
ctx.closePath();
ctx.fillStyle=color;
ctx.fill();
}

function drawGround(){
ctx.beginPath();
ctx.moveTo(0,H);

let start=Math.floor(cameraX/70)-2;
let end=start+Math.ceil(W/70)+5;

for(let i=start;i<=end;i++){
if(i<0)continue;

let p=world.points[i];
if(!p)continue;

let x=p.x-cameraX;
let y=p.y;

if(i===start)ctx.lineTo(x,y);
else ctx.lineTo(x,y);
}

ctx.lineTo(W,H);
ctx.closePath();

ctx.fillStyle="#76502e";
ctx.fill();

ctx.beginPath();

for(let i=start;i<=end;i++){
if(i<0)continue;

let p=world.points[i];
if(!p)continue;

let x=p.x-cameraX;
let y=p.y;

if(i===start)ctx.moveTo(x,y);
else ctx.lineTo(x,y);
}

ctx.strokeStyle="#5f3d20";
ctx.lineWidth=5;
ctx.stroke();

ctx.beginPath();

for(let i=start;i<=end;i++){
if(i<0)continue;

let p=world.points[i];
if(!p)continue;

let x=p.x-cameraX;
let y=p.y;

if(i===start)ctx.moveTo(x,y-3);
else ctx.lineTo(x,y-3);
}

ctx.strokeStyle="#4d9b42";
ctx.lineWidth=9;
ctx.stroke();
}

function drawTrees(){
let start=Math.floor(cameraX/350)-2;
let end=start+Math.ceil(W/350)+5;

for(let i=start;i<=end;i++){
let x=i*350+100-cameraX;
let y=groundY(i*350+100);

ctx.fillStyle="#593c25";
ctx.fillRect(x-5,y-55,10,55);

ctx.beginPath();
ctx.arc(x,y-70,30,0,Math.PI*2);
ctx.fillStyle="#3d813e";
ctx.fill();

ctx.beginPath();
ctx.arc(x-18,y-55,22,0,Math.PI*2);
ctx.fillStyle="#4d9947";
ctx.fill();

ctx.beginPath();
ctx.arc(x+18,y-55,22,0,Math.PI*2);
ctx.fillStyle="#4d9947";
ctx.fill();
}
}

function drawCoin(coin){
let x=coin.x-cameraX;
let y=coin.y;

if(x<-50||x>W+50)return;

ctx.save();
ctx.translate(x,y);

ctx.beginPath();
ctx.arc(0,0,13,0,Math.PI*2);
ctx.fillStyle="#ffd52a";
ctx.fill();

ctx.lineWidth=3;
ctx.strokeStyle="#d89000";
ctx.stroke();

ctx.fillStyle="#fff1a1";
ctx.font="bold 14px Arial";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.fillText("$",0,1);

ctx.restore();
}

function drawFuel(can){
let x=can.x-cameraX;
let y=can.y;

if(x<-50||x>W+50)return;

ctx.save();
ctx.translate(x,y);

ctx.fillStyle="#e53935";
ctx.fillRect(-12,-16,24,32);

ctx.fillStyle="#fff";
ctx.font="bold 17px Arial";
ctx.textAlign="center";
ctx.textBaseline="middle";
ctx.fillText("F",0,2);

ctx.restore();
}

function drawWheel(x,y){
ctx.save();
ctx.translate(x,y);

ctx.beginPath();
ctx.arc(0,0,17,0,Math.PI*2);
ctx.fillStyle="#222";
ctx.fill();

ctx.beginPath();
ctx.arc(0,0,9,0,Math.PI*2);
ctx.fillStyle="#777";
ctx.fill();

ctx.beginPath();
ctx.arc(0,0,4,0,Math.PI*2);
ctx.fillStyle="#ccc";
ctx.fill();

ctx.restore();
}

function drawCar(){
let x=car.x-cameraX;
let y=car.y;

ctx.save();
ctx.translate(x,y);
ctx.rotate(car.angle);

ctx.fillStyle="rgba(0,0,0,.2)";
ctx.beginPath();
ctx.ellipse(0,23,55,9,0,0,Math.PI*2);
ctx.fill();

ctx.fillStyle="#e94b35";
ctx.beginPath();
ctx.roundRect(-41,-17,82,34,8);
ctx.fill();

ctx.fillStyle="#c73527";
ctx.beginPath();
ctx.moveTo(-25,-17);
ctx.lineTo(-10,-37);
ctx.lineTo(18,-37);
ctx.lineTo(32,-17);
ctx.closePath();
ctx.fill();

ctx.fillStyle="#8dd9ef";
ctx.beginPath();
ctx.moveTo(-7,-33);
ctx.lineTo(5,-33);
ctx.lineTo(13,-19);
ctx.lineTo(-15,-19);
ctx.closePath();
ctx.fill();

ctx.fillStyle="#72c8e1";
ctx.beginPath();
ctx.moveTo(8,-33);
ctx.lineTo(17,-33);
ctx.lineTo(28,-19);
ctx.lineTo(15,-19);
ctx.closePath();
ctx.fill();

ctx.fillStyle="#222";
ctx.fillRect(27,-10,9,5);

drawWheel(-27,18);
drawWheel(28,18);

ctx.restore();
}

function draw(){
drawSky();
drawMountains();
drawTrees();
drawGround();

for(const coin of world.coins){
if(!coin.taken)drawCoin(coin);
}

for(const can of world.fuelCans){
if(!can.taken)drawFuel(can);
}

drawCar();
}

function loop(time){
if(!running)return;

let dt=(time-lastTime)/1000;
dt=Math.min(dt,.033);
lastTime=time;

update(dt);
draw();

if(running)requestAnimationFrame(loop);
}

function keyDown(e){
if(e.key==="ArrowRight"||e.key.toLowerCase()==="d"){
keys.right=true;
e.preventDefault();
}

if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a"){
keys.left=true;
e.preventDefault();
}
}

function keyUp(e){
if(e.key==="ArrowRight"||e.key.toLowerCase()==="d"){
keys.right=false;
}

if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a"){
keys.left=false;
}
}

window.addEventListener("keydown",keyDown);
window.addEventListener("keyup",keyUp);

function buttonControl(button,key){
button.addEventListener("pointerdown",e=>{
e.preventDefault();
keys[key]=true;
});

button.addEventListener("pointerup",e=>{
e.preventDefault();
keys[key]=false;
});

button.addEventListener("pointerleave",()=>{
keys[key]=false;
});

button.addEventListener("pointercancel",()=>{
keys[key]=false;
});
}

buttonControl(document.getElementById("leftBtn"),"left");
buttonControl(document.getElementById("rightBtn"),"right");

startBtn.addEventListener("click",startGame);
restartBtn.addEventListener("click",startGame);

resetGame();
draw();