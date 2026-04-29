let video;
let hands;
let detections = [];

let currentFinger = "None";

let drawingLayer;
let lastSend = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);

  drawingLayer = createGraphics(windowWidth, windowHeight);
  drawingLayer.clear();

  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  hands = new Hands({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
  });

  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 0,        // 🔥 lighter model = no crash
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
  });

  hands.onResults((results) => {
    detections = results.multiHandLandmarks || [];
  });
  setInterval(() => {
        if (video.loadedmetadata) {
            hands.send({ image: video.elt });
        }
    }, 50);
}
function draw() {
  image(video, 0, 0, width, height);

  // 🔥 only send frames every ~80ms (prevents freezing)

  if (detections.length > 0) {
    let hand = detections[0];

    drawBubbles(hand);
    detectFinger(hand);
  }

  image(drawingLayer, 0, 0);
  drawLabel();
}
function drawBubbles(hand) {
  fill(0, 255, 255);
  noStroke();

  for (let p of hand) {
    circle(p.x * width, p.y * height, 6);
  }
}
function detectFinger(hand) {

  // finger states
  let indexUp =
    hand[8].y < hand[6].y - 0.01;

  let middleUp =
    hand[12].y < hand[10].y - 0.01;

  let ringUp =
    hand[16].y < hand[14].y - 0.01;

  let pinkyUp =
    hand[20].y < hand[18].y - 0.01;

  let thumbUp =
    Math.abs(hand[4].x - hand[3].x) > 0.04;

  let upCount =
    indexUp + middleUp + ringUp + pinkyUp + thumbUp;

  if (upCount !== 1) {
    currentFinger = "None";
    drawingLayer.lastX = null;
    drawingLayer.lastY = null;
    return;
  }

  let tip, color;

  // 👇 choose ACTIVE finger + correct TIP position
  if (indexUp) {
    currentFinger = "Index";
    color = "red";
    tip = hand[8];
  }
  else if (middleUp) {
    currentFinger = "Middle";
    color = "orange";
    tip = hand[12];
  }
  else if (ringUp) {
    currentFinger = "Ring";
    color = "yellow";
    tip = hand[16];
  }
  else if (pinkyUp) {
    currentFinger = "Pinky";
    color = "green";
    tip = hand[20];
  }
  else if (thumbUp) {
    currentFinger = "Thumb";
    color = "blue";
    tip = hand[4];
  }

  // convert to screen space
  let x = tip.x * width;
  let y = tip.y * height;

  drawingLayer.stroke(color);
  drawingLayer.strokeWeight(6);
  drawingLayer.strokeCap(ROUND);

  if (drawingLayer.lastX != null) {
    drawingLayer.line(drawingLayer.lastX, drawingLayer.lastY, x, y);
  }

  drawingLayer.lastX = x;
  drawingLayer.lastY = y;
}
function drawLabel() {
  fill(255);
  textSize(28);
  textAlign(CENTER, CENTER);
  text(currentFinger, width / 2, 50);
}