onmessage = function (e) {
    var xhr=new XMLHttpRequest();
    var data = e.data;
    function postForm(url, values, callback) {
        xhr.open('POST', url);
        xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded; charset=UTF-8");
        xhr.responseType = 'json';
        xhr.onload = function() {
            if (xhr.status < 200 || xhr.status >= 300 || !xhr.response) {
                var message = 'The server could not complete that request.';
                if (xhr.status === 403) message = 'This game link is out of date. Go home and start a new game.';
                postMessage({from: 'error', message: message, status: xhr.status});
                return;
            }
            callback(xhr.response);
        };
        xhr.onerror = function() { postMessage({from: 'error', message: 'Connection lost. Please retry.'}); };
        xhr.send(new URLSearchParams(values).toString());
    }
    switch (data.do) {
        case 'getAiMove':
            postForm('/aiMove', {gameFEN: data.fen, skillLevel: data.skillLevel, gameId: data.gameId, uniqueId: data.uniqueId}, function(responseObj) {
                postMessage({from: 'ai', aiMove: responseObj.aiMove});
            });
            break;

        case 'storeMove':
            postForm('/storeMove', {
                uniqueId: data.uniqueId, FEN: data.fen, move: data.move, timeTaken: data.time,
                gameId: data.gameId, moveNo: data.moveNo, gamePgn: data.gamePgn
            }, function(responseObj) {
                postMessage({from: 'storage', oppTime: responseObj.opponentRemainingTime});
            });
            break;

        case 'analyse':
            postForm('/analyseBoard', {fen: data.fen}, function(responseObj) {
                postMessage({from: 'analyse', score: responseObj.Score});
            });
            break;
    }
}
