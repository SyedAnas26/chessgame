var $status = $('#status')
var whiteSquareGrey = '#a9a9a9'
var blackSquareGrey = '#696969'
var alertStatus = null;
var interval;
var moveNo = 0;
var baseTime;
var player2Timer = document.querySelector('#player2Time');
var player1Timer = document.querySelector('#player1Time');
var mode;
var left=false  ;
let chessboard = null;
var GameStatus = "waiting";
var positionReady = false;
var pendingStart = false;
var announcedStart = false;
var aiThinking = false;
var turnApplied = false;
var playerColor = localStorage["playerColor"];
var statusCalled = false;
var uniqueidServer;
var alterStatus = null;
var disableOtherCall = false;
var c = 0;
var aiMove;
var timer = 0;
var t;
var timer_is_on = 0;
var x = window.location.origin;
var position_to = '';
var position_from = '';
var difficulty;
var gameId;
var winner;
var changedBg = 0;
var extraTime;
var notWrong;
var player2CurrenSeconds;
var player1CurrenSeconds;
var serverTimesLoaded = false;
var uniqueId;
var gamePgnSoFar;
var alertStatus;
var winTeam;
var fullName;
var player2Score;
var Score;
var mute = false;
var player1turn;
var videoCheck = false;
var peerConnection = null;
var pendingIceCandidates = [];
var videoElements;
var localVideo;
var remoteVideo;
var remoteAudio;
var chatBox;
var timerBox;
const chess = new Chess()
var boardFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
var webSocket;
var stream;
let board1 = null;
var webSocketConnection = "notConnected";
var url = location.href;
var ws = x.replace('https://', 'wss://').replace('http://', 'ws://');
var queryParams = new URLSearchParams(window.location.search);
mode = queryParams.get('mode');
gameId = queryParams.get('gameid');
uniqueId = queryParams.get('id');
var savedSeat = localStorage.getItem('seat:' + gameId);
if (savedSeat === 'w' || savedSeat === 'b') playerColor = savedSeat;
var webSocketUrl = ws + '/socket/game/' + gameId + '/' + uniqueId;
if (mode === 'multi') {
    webSocket = new WebSocket(webSocketUrl + '?token=' + encodeURIComponent(queryParams.get('token') || ''));
    webSocket.onopen = function () {
        if (GameStatus !== 'starts') $status.text('Waiting for your opponent');
    };
} else {
    webSocket = {readyState: 0, send: function() {}};
}
var mightBeBack=false;
var backgroundWorker = undefined;
if (typeof (Worker) !== "undefined") {
    if (typeof (backgroundWorker) == "undefined") {
        backgroundWorker = new Worker('/clientlib/js/backgroundWorker.js');
    }
} else {
    window.lpNotice('This browser can’t run the game engine.', 'warn');
}
var configuration = {
	"iceServers": [{"urls": "stun:stun.l.google.com:19302"}]
};


$('.chat-input input').keyup(function (e) {
    if ($(this).val() == '')
        $(this).removeAttr('good');
    else
        $(this).attr('good', '');
});

$.ajax({
    url: x + "/getUserId",
    type: 'POST',
    success: function (response) {
        if (response.user_id === 'null') {
            if (!isGuestPlayer()) {
                location = '/loginpage/signin?notice=signed-out&next=' + encodeURIComponent(location.pathname + location.search);
                return;
            }
            uniqueidServer = uniqueId ;
            fullName = 'Guest';
            localStorage.setItem("guestId",uniqueId);
        } else {
            fullName = response.user_name;
            uniqueidServer = String(response.unique_id);
        }
        var youLabel = document.querySelector('.self-card .player-meta strong');
        if (youLabel && fullName) youLabel.textContent = fullName;
        if (String(uniqueId) !== String(uniqueidServer)) {
            console.log("uniqueId = " + uniqueId + "server " + uniqueidServer)
            location = "/homepage/" + uniqueidServer + "?notice=wrong-game";
        }
        console.log("uni S " + uniqueidServer)
        console.log('difficulty ajax success!!');
    }
});
window.onload = function () {

    var url = location.href;
    if (mode === "computer") {
        difficulty = localStorage.getItem('skill:' + gameId) || localStorage.skillLevel || '10';
        localStorage.setItem('skill:' + gameId, String(difficulty));
        GameStatus = "starts";
    }
    extraTime = parseInt(localStorage["extraTime"], 10);
    baseTime = parseInt(localStorage["baseTime"], 10);
    if (!isFinite(baseTime)) baseTime = 0;
    if (!isFinite(extraTime)) extraTime = 0;
    console.log("extraTime " + extraTime)
    console.log("gameId " + gameId)
    console.log("skillLevel " + difficulty)
    console.log("playerColor  " + playerColor)
    console.log("unique " + uniqueId)
    console.log("baseTime " + baseTime)
    applySavedLook();
    if (playerColor !== 'w' && playerColor !== 'b') playerColor = 'w';
    player2CurrenSeconds = baseTime;
    player1CurrenSeconds = baseTime;
    webSocketConnection = mode === 'multi' ? "connected" : "notConnected";
    applySeat(playerColor);
    $.ajax({
        url: x + "/getGamePosition",
        type: 'POST',
        data: {"gameId": gameId, "uniqueId": uniqueId},
        success: function (response) {
            if (!response || typeof response !== 'object') {
                finishLoad();
                return;
            }
            if (response.gameFormat) applyTimeControl(response.gameFormat);
            if (response.yourColor) applySeat(response.yourColor);
            var restoredPlayerTime = parseInt(response.player1Time, 10);
            var restoredOpponentTime = parseInt(response.player2Time, 10);
            if (isFinite(restoredPlayerTime) && restoredPlayerTime >= 0) player1CurrenSeconds = restoredPlayerTime;
            if (isFinite(restoredOpponentTime) && restoredOpponentTime >= 0) player2CurrenSeconds = restoredOpponentTime;
            serverTimesLoaded = isFinite(restoredPlayerTime) || isFinite(restoredOpponentTime);
            if (response.result && Number(response.result) !== 0) statusCalled = true;
            if (response.gamePosition) setPositions(response.gamePosition);
            finishLoad();
        },
        error: function (xhr) {
            if (xhr.status === 403) {
                location = isGuestPlayer()
                    ? '/?notice=rejoin'
                    : '/loginpage/signin?notice=signed-out&next=' + encodeURIComponent(location.pathname + location.search);
                return;
            }
            window.lpNotice('The saved game could not be loaded.', 'warn');
        }
    })
    videoElements = document.getElementById('videoElements');
    localVideo = document.getElementById('localVideo');
    remoteVideo = document.getElementById('remoteVideo');
    remoteAudio = document.getElementById('remoteAudio');
    chatBox = document.getElementById('chatBox');
    timerBox = document.getElementById('timerBox');


    if (mode==='multi') {
        chatBox.style.visibility='visible';
    } else {
        chatBox.style.display='none';
    }
    if (mode === 'computer') {
        var engineLabel = document.querySelector('.opponent-card .player-meta strong');
        if (engineLabel) engineLabel.textContent = 'Stockfish';
    }
    showClock(player1CurrenSeconds, player1Timer);
    showClock(player2CurrenSeconds, player2Timer);
    alignPlayBoard();
}


import {
    INPUT_EVENT_TYPE,
    MOVE_INPUT_MODE,
    MARKER_TYPE,
    COLOR,
    Chessboard
} from "/clientlib/cm-chessboard/Chessboard.js"
import {createBoard3d} from "/clientlib/js/board3d.js"

function inputHandler(event) {
    console.log("event", event)
    if (event.type === INPUT_EVENT_TYPE.moveStart) {
        chessboard.setPosition(chess.fen());
        removeGreySquares();
        highlightLegalMoves(event.square);
    }
    if (event.type === INPUT_EVENT_TYPE.moveDone) {
        removeGreySquares();
        position_to = event.squareTo;
        position_from = event.squareFrom;
        const move = {from: event.squareFrom, to: event.squareTo}
        const result = chess.move(move)
        if (result) {
            playerMoved(event, result);
        } else {
            if (!checkPromotionMove(event)) {
                if (event.squareFrom !== event.squareTo) {
                    wrongMoveSound();
                }
            }
        }
        return result
    } else {
        return true
    }
}

chessboard = new Chessboard(document.getElementById("myBoard"), {
    position: chess.fen(),
    sprite: {url: "/img/chessboard-sprite.svg"},
    responsive: true,
    animationDuration: 220,
    style: {cssClass: "green", aspectRatio: 1, showCoordinates: true},
    moveInputMode: MOVE_INPUT_MODE.dragPiece
})
chessboard.disableMoveInput()
var board3d = null;
var selected3d = null;
var boardFrame = document.querySelector(".play-layout .board-frame");
if (boardFrame) {
    board3d = createBoard3d(boardFrame, {onSquare: playFrom3d});
    var setPosition = chessboard.setPosition.bind(chessboard);
    chessboard.setPosition = function (fen, animated) {
        var result = setPosition(fen, animated);
        if (board3d) board3d.sync(chess.fen());
        return result;
    };
    var setOrientation = chessboard.setOrientation.bind(chessboard);
    chessboard.setOrientation = function (color) {
        var result = setOrientation(color);
        if (board3d) board3d.setOrientation(color);
        return result;
    };
    board3d.sync(chess.fen());
    board3d.setOrientation(playerColor === "b" ? "b" : "w");
}
var lastBoardSide = 0;
function alignPlayBoard() {
    var frame = document.querySelector('.play-layout .board-frame');
    var stack = document.querySelector('.play-layout .board-stack');
    var score = document.getElementById('scoreBox');
    var panel = document.querySelector('.play-layout .board-panel');
    var row = document.querySelector('.play-layout .board-row');
    if (!frame || !row || !panel) return;
    if (window.matchMedia('(max-width: 1099px)').matches) {
        lastBoardSide = 0;
        frame.style.width = '';
        frame.style.height = '';
        if (stack) { stack.style.width = ''; stack.style.height = ''; }
        if (score) score.style.height = '';
        panel.style.removeProperty('--board-span');
        return;
    }
    var side = Math.floor(Math.min(row.clientWidth - 22, row.clientHeight));
    if (side < 160 || Math.abs(side - lastBoardSide) < 2) return;
    lastBoardSide = side;
    if (stack) {
        stack.style.width = side + 'px';
        stack.style.height = side + 'px';
    }
    frame.style.width = '100%';
    frame.style.height = '100%';
    if (score) score.style.height = side + 'px';
    panel.style.setProperty('--board-span', (side + 22) + 'px');
    requestAnimationFrame(function () {
        if (chessboard && chessboard.view) chessboard.view.handleResize();
    });
}
window.addEventListener('resize', alignPlayBoard);
if (window.ResizeObserver) {
    var boardRow = document.querySelector('.play-layout .board-row');
    if (boardRow) new ResizeObserver(alignPlayBoard).observe(boardRow);
}
requestAnimationFrame(alignPlayBoard);
board1 = new Chessboard(document.getElementById("board1"), {
    position: chess.fen(),
    sprite: {url: "/img/chessboard-sprite.svg"},
    responsive: true,
    animationDuration: 180,
    style: {cssClass: "green", aspectRatio: 1, showCoordinates: false}
});
function call() {
    var x = document.getElementById("callStatus");
    if (x.innerHTML === "Calling..." || x.innerHTML === "Connected!") {
        x.innerHTML = "Call Ended";
        disableOtherCall = false;
        hangUp();
    } else {
        x.innerHTML = "Calling...";
        disableOtherCall = true;
        makeCall();
    }
}


async function makeCall() {
    if (!webSocket || webSocket.readyState !== WebSocket.OPEN) {
        document.getElementById('callStatus').textContent = 'Your opponent is not connected';
        disableOtherCall = false;
        videoCheck = false;
        var voiceButton = document.getElementById('voiceCall');
        if (voiceButton) voiceButton.textContent = 'Connect';
        return;
    }
    try {
        peerConnection = new RTCPeerConnection(configuration);
        stream = await navigator.mediaDevices.getUserMedia({audio: true, video: videoCheck});
        stream.getTracks().forEach(function(track) { peerConnection.addTrack(track, stream); });
        configurePeerConnection();
        if (videoCheck) showVideoCall();
        else document.getElementById('callStatus').textContent = 'Calling…';
        var offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        webSocket.send(JSON.stringify({type: videoCheck ? "videoOffer" : "audioOffer", offer: peerConnection.localDescription}));
    } catch (error) {
        console.error('Call setup failed', error);
        document.getElementById('callStatus').textContent = 'Call unavailable';
        hangUp(false);
    }
}

function configurePeerConnection() {
    peerConnection.onicecandidate = function(event) {
        if (event.candidate && webSocket && webSocket.readyState === WebSocket.OPEN) {
            webSocket.send(JSON.stringify({type: "candidate", candidate: event.candidate}));
        }
    };
    peerConnection.ontrack = function(event) {
        var remoteStream = event.streams && event.streams[0];
        if (remoteStream) {
            if (videoCheck) {
                remoteVideo.srcObject = remoteStream;
                var waiting = document.getElementById('videoWaiting');
                if (waiting) waiting.hidden = true;
            } else {
                remoteAudio.srcObject = remoteStream;
                document.getElementById('callStatus').textContent = 'Audio connected';
                var voiceButton = document.getElementById('voiceCall');
                if (voiceButton) voiceButton.textContent = 'End';
            }
        }
    };
}

function showVideoCall() {
    if (chatBox) chatBox.style.visibility = 'visible';
    videoElements.style.display = 'block';
    document.getElementById('videoHangUp').style.display = 'inline-flex';
    localVideo.srcObject = stream;
    var waiting = document.getElementById('videoWaiting');
    if (waiting) waiting.hidden = false;
    document.getElementById('callStatus').textContent = 'Camera on';
}

window.voiceCall = function () {
    videoCheck = false;
    if (disableOtherCall) {
        hangUp();
        return;
    }
    var button = document.getElementById('voiceCall');
    if (button) button.textContent = 'End';
    call();
}

window.videoCall = function () {
    videoCheck = true;
    var videoCall = document.getElementById('videoCall');
    if (!disableOtherCall || videoCall.classList.contains('fa-video')) {
        videoCall.classList.toggle('fa-video');
        videoCall.classList.toggle('fa-video-slash');
        call();
    }
}


function playerMoved(event, move) {
    event.chessboard.disableMoveInput();
    stopTimer();
    player1CurrenSeconds += Math.max(0, Number(extraTime) || 0);
    sendUserMove(move, player1CurrenSeconds);
    updateStatus();
    if (mode === 'multi' && webSocket && webSocket.readyState === WebSocket.OPEN) {
        webSocket.send(JSON.stringify({type: "move", content: move.san}));
    }
    if (!statusCalled) startTimer(player2CurrenSeconds, player2Timer);
    playMoveSound(move);
    backgroundWorker.postMessage({'do': 'analyse', 'fen': chess.fen()});
    boardFen = chessboard.getPosition();
    player1turn = false;
    if (mode === 'computer') window.setTimeout(makeAiMove, 1000);
}


function checkPromotionMove(event) {
    chess.moves({square: event.squareFrom})
    var posMoves = chess.moves({verbose: true})
    if (movePossible(posMoves, position_from, position_to)) {
        if (position_to.charAt(1) == 1 && position_from.charAt(1) == 2 || position_to.charAt(1) == 8 && position_from.charAt(1) == 7) {
            // if (orientation === 'white') {
            if (chess.turn() === 'w' && position_to.charAt(1) == 8) {
                document.getElementById("white_promotion_pieces").style.display = "block";
                return true;
            } else if (chess.turn() === 'b' && position_to.charAt(1) == 1) {
                document.getElementById("black_promotion_pieces").style.display = "block";
                return true;
            }
        }
    }
    return false;
}

function isGuestPlayer() {
    return !uniqueId || uniqueId === '0' || String(uniqueId).indexOf('g') === 0;
}

function applySeat(color) {
    if (color !== 'w' && color !== 'b') return;
    playerColor = color;
    localStorage.setItem('playerColor', color);
    localStorage.setItem('seat:' + gameId, color);
    if (!chessboard) return;
    chessboard.setOrientation(color);
    var score = document.getElementById('scoreBox');
    if (score) score.style.transform = color === 'b' ? 'rotate(180deg)' : '';
    var opponentSide = document.querySelector('.opponent-card .player-meta span');
    var selfSide = document.querySelector('.self-card .player-meta span');
    var opponentPiece = document.querySelector('.opponent-card .player-piece');
    var selfPiece = document.querySelector('.self-card .player-piece');
    if (opponentSide) opponentSide.textContent = color === 'b' ? 'White pieces' : 'Black pieces';
    if (selfSide) selfSide.textContent = color === 'b' ? 'Black pieces' : 'White pieces';
    if (opponentPiece) opponentPiece.textContent = color === 'b' ? '♙' : '♟';
    if (selfPiece) selfPiece.textContent = color === 'b' ? '♟' : '♙';
}

function applyTimeControl(format) {
    if (!format) return;
    var base = 0, extra = 0;
    if (format === '1') { base = 15 * 60; extra = 30; }
    else if (format === '2') { base = 0; extra = 0; }
    else if (format === '3') { base = 2 * 60; extra = 10; }
    else if (format === '4') { base = 10 * 60; extra = 0; }
    else if (String(format).indexOf('5&') === 0) {
        var parts = String(format).split('&');
        base = parseInt(parts[1], 10) || 0;
        extra = parseInt(parts[2], 10) || 0;
    } else return;
    baseTime = base;
    extraTime = extra;
    player1CurrenSeconds = base;
    player2CurrenSeconds = base;
    localStorage.setItem('baseTime', String(base));
    localStorage.setItem('extraTime', String(extra));
}

function showClock(seconds, display) {
    if (!display) return;
    if (!baseTime) { display.textContent = '∞'; return; }
    var value = Math.max(0, Number(seconds) || 0);
    var mins = Math.floor(value / 60), secs = value % 60;
    display.textContent = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
}

function resumeTurn() {
    if (turnApplied) return;
    turnApplied = true;
    GameStatus = 'starts';
    chessboard.setPosition(chess.fen());
    if (board1) board1.setPosition(chess.fen());
    if (statusCalled) {
        chessboard.disableMoveInput();
        stopTimer();
        showClock(player1CurrenSeconds, player1Timer);
        showClock(player2CurrenSeconds, player2Timer);
        updateStatus();
        return;
    }
    var myTurn = chess.turn() === playerColor;
    if (myTurn) {
        chessboard.enableMoveInput(inputHandler, playerColor === 'b' ? COLOR.black : COLOR.white);
        showClock(player2CurrenSeconds, player2Timer);
        startTimer(player1CurrenSeconds, player1Timer);
    } else {
        chessboard.disableMoveInput();
        showClock(player1CurrenSeconds, player1Timer);
        if (mode === 'computer') window.setTimeout(makeAiMove, 400);
        else startTimer(player2CurrenSeconds, player2Timer);
    }
    updateStatus();
}

function finishLoad() {
    positionReady = true;
    if (mode === 'multi' && chess.history().length === 0 && !pendingStart && GameStatus !== 'starts') {
        $status.text('Waiting for your opponent');
        chessboard.disableMoveInput();
        showClock(player1CurrenSeconds, player1Timer);
        showClock(player2CurrenSeconds, player2Timer);
        return;
    }
    if (mode === 'multi' && chess.history().length === 0 && (pendingStart || GameStatus === 'starts')) {
        settleStart();
        return;
    }
    pendingStart = false;
    resumeTurn();
}

function settleStart() {
    pendingStart = false;
    GameStatus = 'starts';
    if (chess.history().length > 0) {
        if (!turnApplied) resumeTurn();
        else updateStatus();
        return;
    }
    if (!announcedStart) {
        announcedStart = true;
        window.lpNotice('Your opponent joined. The game starts.');
        if (webSocket && webSocket.readyState === WebSocket.OPEN) {
            webSocket.send(JSON.stringify({type: 'status', content: 'start'}));
        }
    }
    if (!turnApplied) resumeTurn();
}

function setPositions(gamePgnSoFar) {
    if (!gamePgnSoFar || gamePgnSoFar === 'null') return;
    if (!chess.load_pgn(gamePgnSoFar)) {
        window.lpNotice('The saved moves could not be read.', 'warn');
        return;
    }
    chessboard.setPosition(chess.fen());
    var arr = gamePgnSoFar.split(/\d+. |\s+/g);
    var filtered = arr.filter(function (el) {
        return el !== "";
    });
    console.log(arr[arr.length - 1])
    if (arr[arr.length - 1] === "0-1") {
        result = " 0-1";
        statusCalled = true;
        window.lpNotice('Black won the match.', 'warn');
    } else if (arr[arr.length - 1] === "1-0") {
        result = " 1-0";
        statusCalled = true;
        window.lpNotice('White won the match.', 'success');
    } else if (arr[arr.length - 1] === "1/2-1/2") {
        result = " 1/2-1/2";
        statusCalled = true;
        window.lpNotice('The match is drawn.');
    }
    moveNo = chess.history().length;
    addPgnDisplayToUi(gamePgnSoFar);
}

function removeGreySquares() {
    chessboard.removeMarkers(null, null);
    // chessboard.removeMarkers(null, MARKER_TYPE.capture);

}

window.promotePiece = function (piece) {
    var promMove;
    document.getElementById("white_promotion_pieces").style.display = "none";
    document.getElementById("black_promotion_pieces").style.display = "none";
    var checkPieceExist = "" + position_to;
    if (chess.get(checkPieceExist) === null) {
        promMove = "" + position_to + "=" + piece;
    } else {
        promMove = "" + position_from.charAt(0) + "x" + position_to + "=" + piece;
    }
    var move = chess.move(promMove);
    if (!move) return;
    chessboard.setPosition(chess.fen());
    playerMoved({chessboard: chessboard}, move);
}

// document.body.addEventListener("click", function (evt) {
//     document.getElementById("board1").style.visibility = "hidden";
// });

window.askForDraw = function (event) {
    if (!statusCalled) {
        if (event === 'ask') {
            if (mode === 'computer') {
                sendStatus('3');
            } else {
                webSocket.send(JSON.stringify({type: "draw", content: "claiming"}));
                window.lpNotice('Draw offer sent. Waiting for a reply.');
            }
        } else {
            if (mode === 'computer') {
                sendStatus('3');
            } else {
                webSocket.send(JSON.stringify({type: "status", content: "left"}));
            }
        }
    }
}

function markLiveClock(display, secondsLeft) {
    document.querySelectorAll('.player-card').forEach(function (card) {
        card.classList.remove('clock-live', 'clock-low');
    });
    if (!display || !display.closest) return;
    var card = display.closest('.player-card');
    if (!card) return;
    card.classList.add('clock-live');
    if (secondsLeft <= 20) card.classList.add('clock-low');
}

function stopTimer() {
    clearInterval(interval);
    document.querySelectorAll('.player-card').forEach(function (card) {
        card.classList.remove('clock-live', 'clock-low');
    });
}

function playMoveSound(move) {
    if (mute === false) {
        var san = move.san;
        for (var i = 0; i < san.length; i++) {
            if (san.charAt(i) === 'x') {
                document.getElementById("captureSound").play();
                return;
            }
        }
        if (chess.turn() === 'b') {
            document.getElementById("moveSound").play();
        } else {
            document.getElementById('blackMoveSound').play();
        }
    }
}

function wrongMoveSound() {
    if (!mute) {
        document.getElementById("wrongMove").play();
    }
}

function startTimer(duration, display) {
    stopTimer();
    var timer = Math.max(0, Number(duration) || 0), minutes, seconds;
    if (baseTime !== 0) {
        function renderTime(value) {
            var mins = Math.floor(value / 60), secs = value % 60;
            display.textContent = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
        }
        renderTime(timer);
        markLiveClock(display, timer);
        interval = setInterval(function () {
            minutes = parseInt(timer / 60, 10);
            seconds = parseInt(timer % 60, 10);
            if (display === player2Timer) {
                player2CurrenSeconds = (minutes * 60) + seconds;
            } else if (display === player1Timer) {
                player1CurrenSeconds = (minutes * 60) + seconds;
            }
            minutes = minutes < 10 ? "0" + minutes : minutes;
            seconds = seconds < 10 ? "0" + seconds : seconds;
            display.textContent = minutes + ":" + seconds;
            markLiveClock(display, (parseInt(minutes, 10) * 60) + parseInt(seconds, 10));
            window.localStorage.setItem("" + gameId + "Player2", player2CurrenSeconds);
            window.localStorage.setItem("" + gameId + "Player1", player1CurrenSeconds);
            if (baseTime !== 0 && minutes === "00" && seconds === "00") {
                if (display === player1Timer) {
                    window.lpNotice('Time’s up. Your opponent won.', 'warn');
                    if (playerColor === 'b') {
                        sendStatus('1');
                    } else {
                        sendStatus('2');
                    }
                } else {
                    window.lpNotice('Time’s up. You won.', 'success');
                    if (playerColor === 'b') {
                        sendStatus('2');
                    } else {
                        sendStatus('1');
                    }
                }
            }
            timer = Math.max(0, timer - 1);
        }, 1000);
    }
}


var input = document.getElementById("myMesg");

// Execute a function when the user releases a key on the keyboard
input.addEventListener("keyup", function(event) {
    // Number 13 is the "Enter" key on the keyboard
    if (event.keyCode === 13) {
        // Cancel the default action, if needed
        event.preventDefault();
        // Trigger the button element with a click
        document.getElementById("chatInput").click();
    }
});

$('.speaker').click(function (e) {
    e.preventDefault();
    e.stopPropagation();
    $(this).toggleClass('on');
    mute = (mute == false) ? true : false;
});

function saveTextAsFile() {
    var result = '';
    if (statusCalled === true) {
        if (winner === '1') {
            result = ' 1-0';
        } else if (winner === '2') {
            result = ' 0-1';
        } else if (winner === '3') {
            result = ' 1/2-1/2';
        }
    }
    var pgn = chess.pgn();
    var textToSave = pgn + result;
    var textToSaveAsBlob = new Blob([textToSave], {type: "text/plain"});
    var textToSaveAsURL = window.URL.createObjectURL(textToSaveAsBlob);
    var fileNameToSaveAs = gameId + '.pgn';
    var downloadLink = document.createElement("a");
    downloadLink.download = fileNameToSaveAs;
    downloadLink.innerHTML = "Download File";
    downloadLink.href = textToSaveAsURL;
    downloadLink.onclick = destroyClickedElement;
    downloadLink.style.display = "none";
    document.body.appendChild(downloadLink);
    downloadLink.click();
}

function destroyClickedElement(event) {
    document.body.removeChild(event.target);
}

function sendStatus(sts) {
    var gamePgn = chess.pgn()
    if (moveNo >= 0) {
        moveNo = Math.max(1, moveNo + 1);
        if (statusCalled === false && gamePgn !== null) {
            $.ajax({
                url: x + "/gamestatus",
                type: 'POST',
                data: {
                    "gameStatus": sts,
                    "gamePgn": gamePgn,
                    "gameId": gameId,
                    "moveNo": moveNo,
                    "uniqueId": uniqueId
                },
                success: function () {

                    console.log('draw ajax success!!');
                },
                error: function (jqXHR, exception) {
                    console.log('draw ajax Error occured!!');
                }

            });
            statusCalled = true;
            chessboard.disableMoveInput();
            winner = sts;
            stopTimer();
            if ((sts === '1' && playerColor === 'w') || (sts === '2' && playerColor === 'b')) {
                if (!mute) document.getElementById("win").play();
                window.lpNotice('You won the match.', 'success');
            } else if ((sts === '2' && playerColor === 'w') || (sts === '1' && playerColor === 'b')) {
                if (!mute) document.getElementById("lose").play();
                window.lpNotice('Your opponent won the match.', 'warn');
            }
            if (sts === '3') {
                window.lpNotice('The match is drawn.');
                winTeam = 'Draw';
            }
            stopTimer();
            console.log("winner" + winner)
        }
    }

}


function greySquare(square) {
    if (!statusCalled) {
        if (square.flags === 'c') {
            chessboard.addMarker(square.to, MARKER_TYPE.capture);
        }
        chessboard.addMarker(square.to, MARKER_TYPE.dot);
    }
}

webSocket.onmessage = function (event) {
    var data = JSON.parse(event.data);
    var reply;
    console.log('onmessage::' + data);

    switch (data.type) {

        case "message":
            sendMessage('msg-remote', data.content, data.user);
            break;

        case "status":

            if (data.content === 'start') {
                if (mightBeBack) {
                    window.lpNotice('Your opponent is back.');
                    if (webSocket && webSocket.readyState === WebSocket.OPEN) {
                        webSocket.send(JSON.stringify({type: "status", content: "alive"}));
                    }
                    mightBeBack = false;
                    return;
                }
                pendingStart = true;
                if (positionReady) settleStart();
            }
            else if (data.content === 'left') {
                window.lpNotice('Your opponent left the match.', 'warn');
                sendStatus('3');
                left=true;
                hangUp();
                return;
            } else if (data.content === 'oppleft' && left!==true) {
                window.lpNotice('Your opponent left the page. They may come back.', 'warn');
                mightBeBack = true;
                return;
            }else if(data.content==='alive'){
                window.lpNotice('Your opponent is still here.');
            }

            break;

        case "draw":
            if (data.content === 'claiming') {
                window.lpConfirm('Your opponent offered a draw.', {confirm: 'Accept draw', cancel: 'Play on'}).then(function (yes) {
                    if (yes) sendStatus('3');
                    webSocket.send(JSON.stringify({type: "draw", content: yes ? "ok" : "no"}));
                });
            } else if (data.content === "ok") {
                window.lpNotice('Your opponent accepted the draw.');
                sendStatus('3');
            } else if (data.content === "no") {
                window.lpNotice('Your opponent declined the draw.', 'warn');
            }
            break;

        case "move":
            var move = chess.move(data.content, {sloppy: true});
            if (move === null) {
                return;
            }
            chessboard.setPosition(chess.fen());
            if (playerColor == 'w' && statusCalled !== true) {
                chessboard.enableMoveInput(inputHandler, COLOR.white);
            } else if (playerColor == 'b' && statusCalled !== true) {
                chessboard.enableMoveInput(inputHandler, COLOR.black);
            }
            if (!statusCalled) {
                backgroundWorker.postMessage({'do': 'analyse', 'fen': chess.fen()});
            }
            moveNo++;
            player2CurrenSeconds += Math.max(0, Number(extraTime) || 0);
            player1turn = true;
            playMoveSound(move);
            boardFen = chessboard.getPosition();
            stopTimer();
            startTimer(player1CurrenSeconds, player1Timer);
            updateStatus();
            break;

        case "videoOffer":
            window.lpConfirm('Your opponent wants a video call.', {confirm: 'Accept', cancel: 'Decline'}).then(function (yes) {
                if (yes) handleOffer('Video', data.offer);
                else webSocket.send(JSON.stringify({type: "decline", decline: "decline"}));
            });
            break;

        case "audioOffer":
            window.lpConfirm('Your opponent wants an audio call.', {confirm: 'Accept', cancel: 'Decline'}).then(function (yes) {
                if (yes) handleOffer('Audio', data.offer);
                else webSocket.send(JSON.stringify({type: "decline", decline: "decline"}));
            });
            break;


        case "answer":
            handleAnswer(data.answer);
            break;
        //when a remote peer sends an ice candidate to us
        case "candidate":
            handleCandidate(data.candidate);
            break;

        case "leave":
            if (peerConnection != null) {
                window.lpNotice('Your opponent ended the call.');
                hangUp();
            }
            break;

        case "decline":
            window.lpNotice('Your opponent declined the call.', 'warn');
            hangUp();
            break;

        default:
            break;

    }
}

async function handleAnswer(answer) {
    if (!peerConnection) return;
    await peerConnection.setRemoteDescription(answer);
    while (pendingIceCandidates.length) await peerConnection.addIceCandidate(pendingIceCandidates.shift());
    document.getElementById("callStatus").textContent = "Connected";
}

//when we got an ice candidate from a remote user
async function handleCandidate(candidate) {
    if (!peerConnection) return;
    var iceCandidate = new RTCIceCandidate(candidate);
    if (!peerConnection.remoteDescription) pendingIceCandidates.push(iceCandidate);
    else await peerConnection.addIceCandidate(iceCandidate);
}


async function handleOffer(type, offer) {
    try {
        videoCheck = type === 'Video';
        peerConnection = new RTCPeerConnection(configuration);
        stream = await navigator.mediaDevices.getUserMedia({audio: true, video: videoCheck});
        stream.getTracks().forEach(function(track) { peerConnection.addTrack(track, stream); });
        configurePeerConnection();
        if (videoCheck) showVideoCall();
        await peerConnection.setRemoteDescription(offer);
        while (pendingIceCandidates.length) await peerConnection.addIceCandidate(pendingIceCandidates.shift());
        var answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        webSocket.send(JSON.stringify({type: "answer", answer: peerConnection.localDescription}));
        document.getElementById('callStatus').textContent = 'Connecting…';
    } catch (error) {
        console.error('Could not accept call', error);
        document.getElementById('callStatus').textContent = 'Call unavailable';
        hangUp(false);
    }
}


window.hangUp = function (notifyRemote) {
    if (notifyRemote === undefined) notifyRemote = true;
    if (stream) stream.getTracks().forEach(function(track) { track.stop(); });
    if (peerConnection) peerConnection.close();
    stream = null;
    peerConnection = null;
    pendingIceCandidates = [];
    if (videoCheck) {
        if (chatBox) chatBox.style.visibility = 'visible';
        if (videoElements) videoElements.style.display = 'none';
        var waiting = document.getElementById('videoWaiting');
        if (waiting) waiting.hidden = false;
        document.getElementById('videoHangUp').style.display = 'none';
        remoteVideo.srcObject = null;
        localVideo.srcObject = null;
        videoCheck = false;
    }
    document.getElementById('callStatus').textContent = 'Call ended';
    disableOtherCall = false;
    var voiceButton = document.getElementById('voiceCall');
    if (voiceButton) voiceButton.textContent = 'Connect';
    if (notifyRemote && webSocket && webSocket.readyState === WebSocket.OPEN) webSocket.send(JSON.stringify({type: "leave"}));
}

//     if(msg.includes('msgf')){
//         sendMessage('msg-remote',msg.split(',')[1])
//     }
//     if (msg === 'start' && GameStatus !== "starts") {
//         GameStatus = "starts";
//         if (playerColor == 'w') {
//             chessboard.enableMoveInput(inputHandler, COLOR.white)
//         }
//         alert(" Opponent Joined Game Starts ! ");
//         webSocket.send('start');
//         return;
//     }
//     if (msg === 'left') {
//         alert("Opponent left the Match !");
//         sendStatus('3');
//     }
//     if (msg === "ok") {
//         alert("Opponent Accepted Draw Request !");
//         sendStatus('3');
//         return;
//     } else if (msg === "no") {
//         alert("Opponent Rejected ur Draw Request !")
//         return;
//     }
//     if (msg === "draw") {
//         if (confirm("Shall we draw the Match ?")) {
//             sendStatus('3');
//             reply = "ok";
//         } else {
//             reply = "no";
//         }
//         webSocket.send(reply);
//         return;
//     }
//     var move = chess.move(msg, {sloppy: true});
//     if (move === null) {
//         return;
//     }
//     chessboard.setPosition(chess.fen());
//     if (playerColor == 'w' && statusCalled !== true) {
//         chessboard.enableMoveInput(inputHandler, COLOR.white);
//     } else if (playerColor == 'b' && statusCalled !== true) {
//         chessboard.enableMoveInput(inputHandler, COLOR.black);
//     }
//     if (!statusCalled) {
//         backgroundWorker.postMessage({'do': 'analyse', 'fen': chess.fen()});
//     }
//     moveNo++;
//     player1turn = true;
//     playMoveSound(move);
//     boardFen = chessboard.getPosition();
//     stopTimer();
//     if (moveNo <= 1) {
//         startTimer((player1CurrenSeconds), player1Timer);
//     } else {
//         startTimer((player1CurrenSeconds + extraTime), player1Timer);
//     }
//     updateStatus();
// }

function movePossible(posMoves, source, target) {
    for (var i = 0; i < posMoves.length; i++) {
        if (posMoves[i].from === source && posMoves[i].to === target) {
            return true;
        }
    }
    return false;
}


window.sendMessage = function (from, inputMesg, fromUser) {
    if (from.includes('msg-self')) {
        inputMesg = (inputMesg || '').trim();
        if (!inputMesg || !webSocket || webSocket.readyState !== WebSocket.OPEN) return;
        fromUser = fullName;
        webSocket.send(JSON.stringify({type: "message", content: inputMesg, user: fullName}));
        document.getElementById('myMesg').value = '';
    }
    var mesgCont = document.createElement('p');
    mesgCont.classList.add('msg');
    mesgCont.textContent = inputMesg;
    var mesg = document.createElement('div');
    mesg.classList.add('messages');
    mesg.appendChild(mesgCont);
    var postTime = document.createElement('span');
    postTime.classList.add('posttime');
    const date = Date().slice(16, 21);
    postTime.textContent = date;
    var userName = document.createElement('span');
    userName.classList.add('username');
    userName.textContent = fromUser;
    var timeStamp = document.createElement('span');
    timeStamp.classList.add('timestamp');
    timeStamp.appendChild(userName);
    timeStamp.appendChild(document.createTextNode(' • '));
    timeStamp.appendChild(postTime);
    var flr = document.createElement('div');
    flr.classList.add('flr');
    flr.appendChild(mesg);
    flr.appendChild(timeStamp);
    var mesgBox = document.createElement('div');
    mesgBox.classList.add('msg-box');
    mesgBox.appendChild(flr);
    var article = document.createElement('ARTICLE');
    article.classList.add('msg-container');
    article.classList.add(from);
    article.appendChild(mesgBox);
    document.getElementById('windowChat').appendChild(article);
    $(".chat-window").stop().animate({scrollTop: $(".chat-window")[0].scrollHeight}, 1000);

}

function sendUserMove(move, userTime) {
    moveNo++;
    var gameTillNow = chess.pgn();
    var fen = chess.fen();
    backgroundWorker.postMessage({
        'do': 'storeMove',
        'uniqueId': uniqueId,
        'fen': fen,
        'move': move.san,
        'time': userTime,
        'gameId': gameId,
        'moveNo': moveNo,
        'gamePgn': gameTillNow
    })
}

function highlightLegalMoves(square) {
    // get list of possible moves for this square
    var moves = chess.moves({
        square: square,
        verbose: true
    })
    // exit if there are no moves available for this square
    if (moves.length === 0) return
    // highlight the square they moused over
    var fen = chess.fen()
    console.log(fen)

    if (chessboard.getPosition() === fen.split(' ')[[0]] && chess.turn() === playerColor) {
        // highlight the possible squares for this piece
        for (var i = 0; i < moves.length; i++) {
            greySquare(moves[i])
        }
    }
}

function makeAiMove() {
    if (aiThinking || statusCalled) return;
    aiThinking = true;
    callAIToPlay();
    player1turn = true;
    if (moveNo === 2) {
        startTimer(player1CurrenSeconds, player1Timer);
    } else {
        var sec = player1CurrenSeconds + extraTime;
        console.log('Seconds = ' + sec)
        startTimer(sec, player1Timer);
    }
}

function callAIToPlay() {
    moveNo++;
    var fen = chess.fen();
    var gameTillNow = chess.pgn();
    boardFen = chessboard.getPosition();
    stopTimer();
    backgroundWorker.postMessage({'do': 'getAiMove', 'fen': fen, 'skillLevel': difficulty, 'gameId': gameId, 'uniqueId': uniqueId})
}

backgroundWorker.onmessage = function (response) {
    var data = response.data;
    switch (data.from) {
        case 'error':
            aiThinking = false;
            console.error(data.message);
            stopTimer();
            $status.text(data.message || 'Game service unavailable');
            if (data.status !== 403 && chessboard && !statusCalled) {
                chessboard.enableMoveInput(inputHandler, playerColor === 'b' ? COLOR.black : COLOR.white);
            }
            break;
        case 'ai':
            aiThinking = false;
            aiMove = chess.move(data.aiMove, {sloppy: true})
            playMoveSound(aiMove)
            chessboard.setPosition(chess.fen())
            var fen = chess.fen();
            if (!statusCalled) {
                backgroundWorker.postMessage({'do': 'analyse', 'fen': fen});
            }
            var gameTillNow = chess.pgn();
            updateStatus();
            if (playerColor == 'w' && statusCalled !== true) {
                chessboard.enableMoveInput(inputHandler, COLOR.white);
            } else if (playerColor == 'b' && statusCalled !== true) {
                chessboard.enableMoveInput(inputHandler, COLOR.black);
            }
            backgroundWorker.postMessage({
                'do': 'storeMove',
                'uniqueId': uniqueId,
                'fen': fen,
                'move': aiMove.san,
                'time': player2CurrenSeconds,
                'gameId': gameId,
                'moveNo': moveNo,
                'gamePgn': gameTillNow
            });
            break;

        case 'storage':
            break;

        case 'analyse':
            var res = data.score;
            if (chess.turn() === 'b') {
                if (res.toString().startsWith("-")) {
                    res = "+" + Math.abs(parseFloat(res));
                } else {
                    res = "-" + Math.abs(parseFloat(res));
                }
            }
            if (res.toString().startsWith("-")) {
                var increase = 50 + (Math.abs(parseFloat(res)));
                if (increase > 100) {
                    increase = 100;
                }
                if (increase < 0) {
                    increase = 0;
                }
                var set = increase + "%";
                document.getElementById("blackColor").style.height = set;
            } else {
                var decrease = 50 - (parseFloat(res));
                if (decrease > 100) {
                    decrease = 100;
                }
                if (decrease < 0) {
                    decrease = 0;
                }
                var set = decrease + "%";
                document.getElementById("blackColor").style.height = set;
            }
            Score = parseFloat(res);
            document.getElementById("Score").innerHTML = Score;
            break;
    }

}

var boardThemes = ["green", "default", "blue", "wood"];
var pieceSets = [
    {id: "standard", url: "/img/chessboard-sprite.svg"},
    {id: "wood", url: "/img/chessboard-sprite-wood.svg"}
];
var pieceIndex = 0;
var view3d = false;

function paintBoardTheme(theme) {
    document.querySelectorAll(".cm-chessboard").forEach(function (board) {
        board.classList.remove("default", "green", "blue", "wood");
        board.classList.add(theme);
    });
    var button = document.getElementById("boardTheme");
    if (button) button.textContent = theme === "wood" ? "Wood board" : "Board colors";
    if (board3d) board3d.setWood(theme === "wood" || pieceSets[pieceIndex].id === "wood");
}

function paintPieceSet() {
    var set = pieceSets[pieceIndex];
    [chessboard, board1].forEach(function (board) {
        if (!board) return;
        board.props.sprite.url = set.url;
        if (board.view) board.view.redraw();
    });
    var button = document.getElementById("pieceSet");
    if (button) button.textContent = set.id === "wood" ? "Wood pieces" : "Classic pieces";
    if (board3d) board3d.setWood(set.id === "wood" || boardThemes[changedBg] === "wood");
}

function applySavedLook() {
    var theme = localStorage.getItem("boardTheme");
    if (theme && boardThemes.indexOf(theme) >= 0) {
        changedBg = boardThemes.indexOf(theme);
        paintBoardTheme(theme);
    }
    var pieces = localStorage.getItem("pieceSet");
    if (pieces === "wood") {
        pieceIndex = 1;
        paintPieceSet();
    }
    if (localStorage.getItem("board3d") === "1") window.toggle3d();
    var themeButton = document.getElementById("themeToggle");
    if (themeButton) themeButton.textContent = document.documentElement.classList.contains("theme-dark") ? "Light" : "Dark";
}

window.bgReverse = function () {
    changedBg = (changedBg + 1) % boardThemes.length;
    var theme = boardThemes[changedBg];
    localStorage.setItem("boardTheme", theme);
    paintBoardTheme(theme);
}

window.cyclePieces = function () {
    pieceIndex = (pieceIndex + 1) % pieceSets.length;
    localStorage.setItem("pieceSet", pieceSets[pieceIndex].id);
    paintPieceSet();
}

window.toggle3d = function () {
    view3d = !view3d;
    localStorage.setItem("board3d", view3d ? "1" : "0");
    var button = document.getElementById("view3d");
    if (button) button.textContent = view3d ? "2D board" : "3D board";
    if (board3d) {
        board3d.setEnabled(view3d);
        board3d.sync(chess.fen());
        board3d.setOrientation(playerColor === "b" ? "b" : "w");
    }
    selected3d = null;
}

window.toggleTheme = function () {
    var dark = !document.documentElement.classList.contains("theme-dark");
    document.documentElement.classList.toggle("theme-dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
    var button = document.getElementById("themeToggle");
    if (button) button.textContent = dark ? "Light" : "Dark";
}

window.leaveMatch = function () {
    askForDraw("leave");
    var dest = "/";
    if (uniqueId && uniqueId !== "0" && String(uniqueId).indexOf("g") !== 0) dest = "/homepage/" + uniqueId;
    location.href = dest;
}

function playFrom3d(square) {
    if (!view3d || statusCalled) return;
    var turn = chess.turn();
    if (turn !== playerColor) return;
    if (!selected3d) {
        var piece = chess.get(square);
        if (piece && piece.color === turn) {
            selected3d = square;
            board3d.setSelection(square);
        }
        return;
    }
    if (square === selected3d) {
        selected3d = null;
        board3d.setSelection(null);
        return;
    }
    var pieceOnTarget = chess.get(square);
    var moving = chess.get(selected3d);
    if (moving && moving.type === "p" && ((moving.color === "w" && square.charAt(1) === "8") || (moving.color === "b" && square.charAt(1) === "1"))) {
        var legal = chess.moves({square: selected3d, verbose: true}).some(function (move) {
            return move.to === square;
        });
        if (legal) {
            position_from = selected3d;
            position_to = square;
            document.getElementById(turn === "w" ? "white_promotion_pieces" : "black_promotion_pieces").style.display = "block";
            return;
        }
    }
    var move = chess.move({from: selected3d, to: square});
    if (!move) {
        if (pieceOnTarget && pieceOnTarget.color === turn) {
            selected3d = square;
            board3d.setSelection(square);
        } else wrongMoveSound();
        return;
    }
    selected3d = null;
    board3d.setSelection(null);
    chessboard.setPosition(chess.fen(), true);
    playerMoved({chessboard: chessboard}, move);
}

function updateStatus() {
    var status = ''
    var moveColor = 'White'
    if (chess.turn() === 'b') {
        moveColor = 'Black'
    }

    // checkmate?
    if (chess.in_checkmate()) {
        status = 'Game over, ' + moveColor + ' is in checkmate.'
        if (moveColor === 'White' && statusCalled === false) {
            alertStatus = 'Black won the Match';
            sendStatus('2')
        }
        if (moveColor === 'Black' && statusCalled === false) {
            alertStatus = 'White won the Match';
            sendStatus('1')
        }
    }

    // draw?
    else if (chess.in_draw()) {
        status = 'Game over, drawn position'
        stopTimer();
        sendStatus('3')
    }

    // game still on
    else {
        status = chess.in_check() ? moveColor + ' is in check' : moveColor + ' to move'
    }

    $status.html(status)
    addPgnDisplayToUi(chess.pgn());
}

function removePgnListChilds() {
    const deleteWhitePgnMoves = document.getElementById("whiteMove");
    while (deleteWhitePgnMoves.lastElementChild) {
        deleteWhitePgnMoves.removeChild(deleteWhitePgnMoves.lastElementChild);
    }
    const deleteBlackPgnMoves = document.getElementById("blackMove");
    while (deleteBlackPgnMoves.lastElementChild) {
        deleteBlackPgnMoves.removeChild(deleteBlackPgnMoves.lastElementChild);
    }
}

function addPgnDisplayToUi(gamePgn) {
    removePgnListChilds();
    if (gamePgn !== 'null') {
        var arr = gamePgn.split(/\d+. |\s+/g);
        var movesMade = arr.filter(function (el) {
            return el != "";
        });
        for (var i = 0; i < movesMade.length; i++) {
            if (i === 0 || i % 2 === 0) {
                showPgnInDisplay("whiteMove", movesMade, i, Score);
            } else if (i > 0) {
                showPgnInDisplay("blackMove", movesMade, i, Score);
            }
        }
        var list = document.getElementById("showPgn");
        if (list) list.scrollTop = list.scrollHeight;
    }
}

function showPgnInDisplay(elementId, movesMade, i, sc) {
    var node = document.createElement("LI");
    var a = document.createElement("a");
    node.onmouseover = function () {
        var length = movesMade.length;
        if (movesMade[movesMade.length - 1] === "1/2-1/2" || movesMade[movesMade.length - 1] === "1-0" || movesMade[movesMade.length - 1] === "0-1") length--;
        var game = new Chess();
        game.load_pgn(chess.pgn());
        var loopfor = Math.max(0, length - Math.min(i + 1, length));
        for (var j = 0; j < loopfor; j++) {
            game.undo();
        }
        if (board1) board1.setPosition(game.fen());
    }

    node.onclick = function (event) {
        $('li').removeClass('active');
        $(this).addClass('active');
        event.preventDefault()
        var length = movesMade.length;
        if (movesMade[movesMade.length - 1] === "1/2-1/2" || movesMade[movesMade.length - 1] === "1-0" || movesMade[movesMade.length - 1] === "0-1") length--;
        var game = new Chess();
        game.load_pgn(chess.pgn());
        var loopfor = Math.max(0, length - Math.min(i + 1, length));
        for (var j = 0; j < loopfor; j++) {
            game.undo();
        }
        if (board1) board1.setPosition(game.fen());
    }
    a.textContent = "" + movesMade[i];
    a.setAttribute("href", "#");
    node.appendChild(a);
    if (i === (movesMade.length - 1)) {
        node.classList.add("active");
    }
    node.classList.add("displaySmallBoard");
    document.getElementById(elementId).appendChild(node);
}
