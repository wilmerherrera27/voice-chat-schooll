const socket = io();

const statusText = document.getElementById("status");
const muteBtn = document.getElementById("muteBtn");
const remoteAudio = document.getElementById("remoteAudio");

let localStream;
let peerConnection;
let remoteUserId;
let muted = false;

const config = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302"
    }
  ]
};

async function startMic() {

  localStream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: false
  });

  statusText.innerText = "Micrófono activo";
}

function createPeerConnection() {

  peerConnection = new RTCPeerConnection(config);

  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });

  peerConnection.ontrack = (event) => {
    remoteAudio.srcObject = event.streams[0];
    statusText.innerText = "Conectado";
  };

  peerConnection.onicecandidate = (event) => {

    if(event.candidate && remoteUserId){

      socket.emit("ice-candidate",{
        to:remoteUserId,
        candidate:event.candidate
      });

    }
  };
}

socket.on("ready", async(otherUserId)=>{

  remoteUserId = otherUserId;

  createPeerConnection();

  const offer = await peerConnection.createOffer();

  await peerConnection.setLocalDescription(offer);

  socket.emit("offer",{
    to:remoteUserId,
    offer
  });

});

socket.on("offer", async(data)=>{

  remoteUserId = data.from;

  createPeerConnection();

  await peerConnection.setRemoteDescription(data.offer);

  const answer = await peerConnection.createAnswer();

  await peerConnection.setLocalDescription(answer);

  socket.emit("answer",{
    to:remoteUserId,
    answer
  });

});

socket.on("answer", async(data)=>{

  await peerConnection.setRemoteDescription(data.answer);

});

socket.on("ice-candidate", async(data)=>{

  await peerConnection.addIceCandidate(data.candidate);

});

muteBtn.addEventListener("click",()=>{

  muted = !muted;

  localStream.getAudioTracks().forEach(track=>{
    track.enabled = !muted;
  });

  muteBtn.innerText = muted
    ? "Activar micrófono"
    : "Silenciar micrófono";

});

startMic();