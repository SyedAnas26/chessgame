
var baseTime = null;
    var skillLevel = null;
    var extratime = null;
    var playerColor = null;
    var mode;
    var challengeType;
    var extraTime=null;
    var difficulty=null;


    var modal=document.getElementById("myModal");
    var diffModal=document.getElementById("difficultyModal");
    var joinModal=document.getElementById("joinModal");
    var pgnAnalyse=document.getElementById("pgnAnalyse");
    var close=document.getElementsByClassName("close")[0];
    var close1=document.getElementsByClassName("close")[1];
    var close2=document.getElementsByClassName("close")[2];

    if(localStorage.getItem("invite")==="true") {
            localStorage.setItem("invite","false");
            location = localStorage.getItem("inviteLink");
        }
        var userId= '';
        var userName= '';
        var uniqueId;
        var path=window.location.href;
        var paths=path.split('/');
        var guest=true;
        var x=window.location.origin;
        var splitPath=path.split('/');
        window.onload = function() {

            $.ajax({
                url: x+"/getUserId",
                type: 'POST',
                success: function(response) {
                    userId=response.user_id;
                    userName=response.user_name;
                    uniqueId = response.unique_id == null ? '0' : String(response.unique_id);
                    console.log('userId '+userId);
                    if (userId==='null'){
                        uniqueId = '0';
                        guest=true;
                        userName="Player";
                        document.getElementById('signin').style.display='block';
                        document.getElementById('signup').style.display='inline-flex';
                    }
                    else if(userId!=='null'){
                        if(paths.length<=4){
                            location='/homepage/'+uniqueId+window.location.search;
                        }
                        document.getElementById('logout').style.display='block';
                        document.getElementById('analyseMyHistory').style.display='block';
                        if (userName && userName !== 'null') {
                            document.getElementById('navUser').textContent = userName;
                            document.getElementById('navUser').style.display = 'inline';
                        }
                        guest=false;
                    }
                }
            }).fail(function() {
                // Keep the static UI preview useful when the servlet backend is offline.
                document.getElementById('signin').style.display = 'block';
                document.getElementById('signup').style.display = 'inline-flex';
            });
        }



    function showConfiguration(value){

        if(value=='vsComp' || value=='multi'){
            if(value=='multi'){
                if(guest){
                    showToast('Sign in to challenge a friend.');
                    return;
                }
            }
            openDialog(diffModal);
            mode=value;
            document.getElementById('game-config-title').textContent = value === 'vsComp' ? 'Play the engine' : 'Challenge a friend';
            document.querySelector('#difficultyModal .modal-intro').textContent = value === 'vsComp'
                ? 'Pick a clock, a strength, and the side you want.'
                : 'Pick a clock and the side you want to play.';
            clearConfigError();
            if (value === 'multi') {
                document.getElementsByClassName("skillLevel")[0].style.display = "none";
                document.getElementsByClassName("skillLevel")[1].style.display = "none";

            }else if(value==='vsComp'){
                document.getElementsByClassName("skillLevel")[0].style.display = "block";
                document.getElementsByClassName("skillLevel")[1].style.display = "block";
            }
        }else if(value==='join'){
            openDialog(joinModal);
        }
        else if(value==='history'){
            if(guest){
                showToast('Sign in to see your games.');
                return;
            }
            window.location.href=x+"/watchHistory"+"/"+uniqueId;
        }
        else if(value==='pgnAnalyse'){
            document.getElementById("fileUpload").action=x+"/upload";
            openDialog(pgnAnalyse);
        }

    }
    function openDialog(panel) {
        [diffModal, joinModal, pgnAnalyse].forEach(function (item) {
            if (!item) return;
            item.classList.toggle('is-open', item === panel);
            item.style.display = '';
        });
        modal.classList.add('is-open');
        modal.style.display = '';
        modal.setAttribute('aria-hidden', 'false');
    }
    function closeDialog() {
        [diffModal, joinModal, pgnAnalyse].forEach(function (item) {
            if (!item) return;
            item.classList.remove('is-open');
            item.style.display = '';
        });
        modal.classList.remove('is-open');
        modal.style.display = '';
        modal.setAttribute('aria-hidden', 'true');
    }
    window.closeDialog = closeDialog;
    [close, close1, close2].forEach(function (button) {
        if (button) button.onclick = closeDialog;
    });
    function myFunction() {
        var x = document.getElementById("myTopnav");
        if (x.className === "topnav") {
            x.className += " responsive";
        } else {
            x.className = "topnav";
        }
    }


    var slider = document.getElementById("skill");
     var output = document.getElementById("sliderValue");
output.innerHTML = slider.value;

slider.oninput = function() {
  output.innerHTML = this.value;
}

    // $(document).on("click",'body *',function () {


    //        if($(this)[0]!==document.getElementById('userId')){
    // var content=document.getElementsByClassName('dropdown-content')[0];
    //           if(content.style.display=="block"){
    //            content.style.display="none";
    //           }
    //        }
    //        console.log($(this));
    //    });

    // $('userId').click(function(){
    //       document.getElementsByClassName('dropdown-content')[0].style.display="block";
    // });


    // function dropDown() {
    //     var content=document.getElementById('dropdownContent');
    //     if(content.style.display==="block"){
    //         content.style.display="none";
    //     }else if(content.style.display==="none"){
    //         content.style.display="block";
    //     }
    // };


    window.onclick = function(event) {
        if (event.target == modal) closeDialog();
    }

    function showToast(message) {
        if (window.lpNotice) { window.lpNotice(message); return; }
        var toast = document.getElementById('toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(function () { toast.classList.remove('show'); }, 2800);
    }
    function clearConfigError() {
        var box = document.getElementById('configError');
        if (!box) return;
        box.hidden = true;
        box.textContent = '';
    }
    function showConfigError(message) {
        var box = document.getElementById('configError');
        if (!box) { showToast(message); return false; }
        box.hidden = false;
        box.textContent = message;
        return false;
    }

    function clickResp(type, buttonNo, button) {
        document.querySelectorAll('.time-option').forEach(function (option) { option.classList.remove('is-selected'); });
        if (button) button.classList.add('is-selected');
        clearConfigError();
        if (type === 'standard') {
            baseTime = 15 * 60;
            extratime = 30;
            challengeType = 1;
        } else if (type === 'unlimited') {
            baseTime = 0;
            extratime = 0;
            challengeType = 2;
        } else if (type === 'lightning') {
            baseTime = 2 * 60;
            extratime = 10;
            challengeType = 3;
        } else if (type === 'blitz') {
            baseTime = 10 * 60;
            extratime = 0;
            challengeType = 4;
        } else if (type === 'custom') {
            baseTime = $('#baseTime').val() * 60;
            extratime = $("#extratime").val();
            challengeType = 5 + "&" + baseTime + "&" + extratime;
        }
    }

    function createGame() {


        playerColor = $("input[name='playerColor']:checked").val();

        skillLevel = document.getElementById('skill').value;


        if (extratime === null || extratime === "") {
            return showConfigError('Choose a time control first.');
        }
        if (baseTime === null || baseTime === "") {
            return showConfigError('Choose a time control first.');
        }
        if (mode === 'vsComp') {
            if (skillLevel === null || skillLevel === "" || skillLevel===undefined) {
                return showConfigError('Set how strong the engine should be.');
            }
        }
        if (playerColor === null || playerColor === undefined) {
            return showConfigError('Choose which side you want to play.');
        }

        var createBtn = document.querySelector('.createGames');
        if (createBtn) { createBtn.disabled = true; }

        var x = window.location.origin;

        if (mode === 'vsComp') {
            $.ajax({
                url: x + "/diff",
                type: 'POST',
                data: {"difficulty": challengeType, "uniqueId": uniqueId},
                success: function (response) {
                    var gameId = String(response.gameId);
                    localStorage["skillLevel"]=skillLevel;
                    localStorage["baseTime"]=baseTime;
                    localStorage["extraTime"]=extratime;
                    localStorage["playerColor"]=playerColor;
                    localStorage.setItem('seat:' + gameId, playerColor);
                    if (skillLevel != null) localStorage.setItem('skill:' + gameId, String(skillLevel));
                    uniqueId = response.uniqueId || uniqueId;
                    document.location.href = x + "/vs?mode=computer&id=" + uniqueId + "&gameid=" + gameId ;                        console.log('difficulty ajax success!!');
                },
                error: function () {
                    if (createBtn) createBtn.disabled = false;
                    showConfigError('The game couldn’t be created. Try again.');
                }
            });
        } else if (mode === 'multi') {
            $.ajax({
                url: x + "/createChallenge",
                type: 'POST',
                data: {"challengeType": challengeType, "uniqueId": uniqueId, "createdPlayAs": playerColor},
                success: function (response) {
                    var gameId = String(response.gameId);
                    var token = response.token;
                    document.location.href = x + "/waitingforopponent/" + token + "/" + gameId;
                    console.log('difficulty ajax success!!');
                },
                error: function () {
                    if (createBtn) createBtn.disabled = false;
                    showConfigError('The challenge couldn’t be created. Try again.');
                }
            });
        }
    }

    function sendFileName() {
        var Pathfilename = document.getElementById('fileName').value;
        var filename = Pathfilename.split("\\").pop();
        var onlyFileName = filename.split(".")[0];
        var label = document.querySelector('.upload-zone strong');
        if (label && filename) label.textContent = filename;
        var x = window.location.origin;
        $.ajax({
            url: x + "/setFileName",
            type: 'POST',
            data: {"fileName": onlyFileName},
            success: function (response) {
                console.log("fileName sent");
            }
        });
    }


    function joinGame() {
        var token = ($('#token').val() || '').trim();
        var joinError = document.getElementById('joinError');
        if (!token) {
            joinError.hidden = false;
            joinError.textContent = 'Enter the challenge code your friend sent you.';
            return;
        }
        joinError.hidden = true;
        $.ajax({
            url: x + "/joinGame",
            type: 'POST',
            data: {"tokenId": token, "uniqueId": uniqueId},
            success: function (response) {
                if (response.invalid === 'true') {
                    joinError.hidden = false;
                    joinError.textContent = 'That code doesn’t match an open game.';
                } else {
                    if (String(uniqueId) === String(response.createdUser)) {
                        playerColor = response.createdByPlayAs;
                    } else if (response.createdByPlayAs === 'w') {
                        playerColor = 'b';
                    } else if (response.createdByPlayAs === 'b') {
                        playerColor = 'w';
                    }
                    if (response.challengeType === '1') {
                        baseTime = 15 * 60;
                        extratime = 30;
                    } else if (response.challengeType === '2') {
                        baseTime = 0;
                        extratime = 0;
                    } else if (response.challengeType === '3') {
                        baseTime = 2 * 60;
                        extratime = 10;
                    } else if (response.challengeType === '4') {
                        baseTime = 10 * 60;
                        extratime = 0;
                    } else if (response.challengeType.startsWith("5")) {
                        baseTime = response.challengeType.split('&')[1];
                        extratime = response.challengeType.split('&')[2];
                    }
                    localStorage["baseTime"]=baseTime;
                    localStorage["extraTime"]=extratime;
                    localStorage["playerColor"]=playerColor;
                    localStorage.setItem('seat:' + String(response.gameId), playerColor);
                    uniqueId = response.joinedUser || uniqueId;
                    location = "/vs?mode=multi&id=" + uniqueId + "&gameid=" + String(response.gameId) + "&token=" + token;
                }
            }
        });
    }

    function resetForm() {
           document.getElementById('contact').reset();
           document.getElementById('message').innerHTML='';
    }


    function sendRedirect(goTo) {
        window.location.href=x+goTo
    }
