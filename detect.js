// --- SECTION 1: Setup ---
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("status");

let model;
let running = true;
let lastSpoken = ""; 
let lastSpokenTime = 0;

// --- SECTION 2: Voice Output ---
function speak(text) {
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-US";
    window.speechSynthesis.speak(speech);
}

// --- SECTION 3: Model Loading ---
async function loadModel() {
    statusText.innerText = "Please wait, Sanjay is waking up..."; 
    
    // Fast variant 'mobilenet_v1' loading
    model = await cocoSsd.load({ base: 'mobilenet_v1' }); 
    
    statusText.innerText = "Sanjay is Ready! Starting Camera...";
    speak("Sanjay is ready. Starting detection.");

    // Model load hote hi seedha camera start karega
    startCamera();
}

// --- SECTION 4: Camera & Detection ---
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480 } 
        });
        video.srcObject = stream;
        
        video.onloadeddata = () => {
            video.play();
            detectFrame(); // Detection loop shuru
        };
    } catch (err) {
        console.error("Camera Error:", err);
        statusText.innerText = "Error: Camera access denied!";
        speak("Please allow camera access so I can see.");
    }
}

async function detectFrame() {
    if (!running) return;

    const predictions = await model.detect(video);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    predictions.forEach(prediction => {
        // Draw Box
        ctx.strokeStyle = "#00FF00";
        ctx.lineWidth = 3;
        ctx.strokeRect(...prediction.bbox);

        // Drawing Label
        ctx.fillStyle = "#00FF00";
        ctx.font = "18px Arial";
        ctx.fillText(prediction.class, prediction.bbox[0], prediction.bbox[1] > 10 ? prediction.bbox[1] - 5 : 10);

        // Distance Alert Logic (Aapne jo pehle manga tha)
        const width = prediction.bbox[2]; 
        let currentTime = Date.now();

        if (prediction.score > 0.6) {
            // Agar object bahut paas hai (Width > 380px)
            if (width > 380) {
                if (currentTime - lastSpokenTime > 3000) {
                    speak(`Warning! The ${prediction.class} is very close.`);
                    lastSpokenTime = currentTime;
                }
            } 
            // Normal Voice Feedback
            else if (prediction.class !== lastSpoken || currentTime - lastSpokenTime > 4000) {
                speak(`I see a ${prediction.class}`);
                lastSpoken = prediction.class;
                lastSpokenTime = currentTime;
            }
        }
    });

    requestAnimationFrame(detectFrame);
}

// Initial Call
loadModel();