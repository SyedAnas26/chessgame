// Perspective board that mirrors the live game. Clicks come back as squares.
export function createBoard3d(host, options) {
    var canvas = document.createElement("canvas");
    canvas.className = "board3d-canvas";
    canvas.hidden = true;
    host.appendChild(canvas);
    var gl = canvas.getContext("webgl", {antialias: true, alpha: false});
    if (!gl) return null;

    var program = buildProgram(gl);
    var meshes = buildMeshes(gl);
    var enabled = false;
    var orientation = "w";
    var wood = false;
    var selection = null;
    var pieces = [];
    var raf = 0;
    var view = new Float32Array(16);
    var proj = new Float32Array(16);
    var mvp = new Float32Array(16);
    var model = new Float32Array(16);
    var inv = new Float32Array(16);

    function resize() {
        var rect = host.getBoundingClientRect();
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = Math.max(2, Math.floor(rect.width * dpr));
        var h = Math.max(2, Math.floor(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        canvas.style.width = rect.width + "px";
        canvas.style.height = rect.height + "px";
    }

    function frame() {
        if (!enabled) return;
        resize();
        var now = performance.now();
        pieces.forEach(function (piece) {
            var t = Math.min(1, (now - piece.t0) / 280);
            var e = 1 - Math.pow(1 - t, 3);
            piece.x = piece.x0 + (piece.x1 - piece.x0) * e;
            piece.z = piece.z0 + (piece.z1 - piece.z0) * e;
            piece.lift = Math.sin(Math.PI * e) * (piece.moving ? 0.55 : 0);
            if (t >= 1) piece.moving = false;
        });
        draw();
        raf = requestAnimationFrame(frame);
    }

    function draw() {
        var w = canvas.width, h = canvas.height;
        gl.viewport(0, 0, w, h);
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0.07, 0.11, 0.09, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        perspective(proj, Math.PI / 5.2, w / h, 0.1, 40);
        lookAt(view, [0, 9.4, 8.6], [0, 0, 0], [0, 1, 0]);
        gl.useProgram(program.prog);
        identity(model);
        multiply(mvp, proj, view);
        invert(inv, mvp);

        for (var rank = 0; rank < 8; rank++) {
            for (var file = 0; file < 8; file++) {
                var light = (file + rank) % 2 === 0;
                var sq = squareName(file, rank);
                var color = wood
                    ? (light ? [0.91, 0.78, 0.58] : [0.62, 0.38, 0.20])
                    : (light ? [0.78, 0.87, 0.79] : [0.28, 0.48, 0.38]);
                if (sq === selection) color = [0.84, 0.95, 0.47];
                place(file, rank, 1, 0.02, 0);
                drawMesh(meshes.square, color);
            }
        }
        placeCenter(0, -0.12, 0, 8.4, 0.16, 8.4);
        drawMesh(meshes.box, wood ? [0.36, 0.22, 0.12] : [0.10, 0.18, 0.14]);

        pieces.forEach(function (piece) {
            var lightPiece = piece.code === piece.code.toUpperCase();
            var color = wood
                ? (lightPiece ? [0.95, 0.88, 0.74] : [0.36, 0.20, 0.11])
                : (lightPiece ? [0.94, 0.95, 0.93] : [0.16, 0.18, 0.17]);
            var kind = piece.code.toLowerCase();
            var mesh = meshes[kind] || meshes.p;
            var y = piece.lift;
            translate(model, piece.x, y, piece.z);
            var mv = new Float32Array(16);
            multiply(mv, view, model);
            multiply(mvp, proj, mv);
            gl.uniformMatrix4fv(program.mvp, false, mvp);
            gl.uniformMatrix4fv(program.model, false, model);
            gl.uniform3fv(program.color, color);
            gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
            gl.enableVertexAttribArray(program.pos);
            gl.vertexAttribPointer(program.pos, 3, gl.FLOAT, false, 24, 0);
            gl.enableVertexAttribArray(program.normal);
            gl.vertexAttribPointer(program.normal, 3, gl.FLOAT, false, 24, 12);
            gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        });
    }

    function place(file, rank, sx, sy, y) {
        var c = center(file, rank);
        translate(model, c[0], y, c[1]);
        scale(model, sx, sy, 1);
        var mv = new Float32Array(16);
        multiply(mv, view, model);
        multiply(mvp, proj, mv);
        gl.uniformMatrix4fv(program.mvp, false, mvp);
        gl.uniformMatrix4fv(program.model, false, model);
    }

    function placeCenter(x, y, z, sx, sy, sz) {
        translate(model, x, y, z);
        scale(model, sx, sy, sz);
        var mv = new Float32Array(16);
        multiply(mv, view, model);
        multiply(mvp, proj, mv);
        gl.uniformMatrix4fv(program.mvp, false, mvp);
        gl.uniformMatrix4fv(program.model, false, model);
    }

    function drawMesh(mesh, color) {
        gl.uniform3fv(program.color, color);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
        gl.enableVertexAttribArray(program.pos);
        gl.vertexAttribPointer(program.pos, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(program.normal);
        gl.vertexAttribPointer(program.normal, 3, gl.FLOAT, false, 24, 12);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }

    function center(file, rank) {
        var f = orientation === "b" ? 7 - file : file;
        var r = orientation === "b" ? 7 - rank : rank;
        return [-3.5 + f, 3.5 - r];
    }

    function squareName(file, rank) {
        return "abcdefgh"[file] + (rank + 1);
    }

    canvas.addEventListener("click", function (event) {
        if (!enabled || !options.onSquare) return;
        var rect = canvas.getBoundingClientRect();
        var x = (event.clientX - rect.left) * (canvas.width / rect.width);
        var y = (event.clientY - rect.top) * (canvas.height / rect.height);
        var square = pickSquare(x, y);
        if (square) options.onSquare(square);
    });

    function pickSquare(px, py) {
        var ndcX = (px / canvas.width) * 2 - 1;
        var ndcY = 1 - (py / canvas.height) * 2;
        var near = transform(inv, [ndcX, ndcY, -1, 1]);
        var far = transform(inv, [ndcX, ndcY, 1, 1]);
        var dirY = far[1] - near[1];
        if (Math.abs(dirY) < 1e-6) return null;
        var t = -near[1] / dirY;
        var x = near[0] + (far[0] - near[0]) * t;
        var z = near[2] + (far[2] - near[2]) * t;
        var f = Math.floor(x + 4);
        var r = Math.floor(4 - z);
        if (orientation === "b") { f = 7 - f; r = 7 - r; }
        if (f < 0 || f > 7 || r < 0 || r > 7) return null;
        return squareName(f, r);
    }

    return {
        setEnabled: function (on) {
            enabled = !!on;
            canvas.hidden = !enabled;
            host.classList.toggle("is-3d", enabled);
            if (enabled) {
                resize();
                cancelAnimationFrame(raf);
                raf = requestAnimationFrame(frame);
            }
        },
        setOrientation: function (color) {
            orientation = color === "b" ? "b" : "w";
            pieces.forEach(function (piece) {
                var c = center(piece.file, piece.rank);
                piece.x = piece.x0 = piece.x1 = c[0];
                piece.z = piece.z0 = piece.z1 = c[1];
                piece.moving = false;
            });
        },
        setWood: function (on) { wood = !!on; },
        setSelection: function (square) { selection = square || null; },
        sync: function (fen) {
            var next = readFen(fen);
            var used = {};
            var kept = [];
            pieces.forEach(function (piece) {
                var key = piece.file + ":" + piece.rank + ":" + piece.code;
                if (next[piece.file + "," + piece.rank] === piece.code && !used[key]) {
                    used[piece.file + "," + piece.rank] = true;
                    kept.push(piece);
                }
            });
            Object.keys(next).forEach(function (key) {
                if (used[key]) return;
                var parts = key.split(",");
                var file = Number(parts[0]);
                var rank = Number(parts[1]);
                var code = next[key];
                var donor = null;
                var best = 1e9;
                for (var i = 0; i < pieces.length; i++) {
                    var old = pieces[i];
                    var oldKey = old.file + "," + old.rank;
                    if (old.code !== code || used[oldKey] || kept.indexOf(old) !== -1) continue;
                    var dist = Math.abs(old.file - file) + Math.abs(old.rank - rank);
                    if (dist < best) { best = dist; donor = old; }
                }
                if (donor) used[donor.file + "," + donor.rank] = true;
                used[key] = true;
                var c = center(file, rank);
                if (donor) {
                    donor.file = file;
                    donor.rank = rank;
                    donor.x0 = donor.x;
                    donor.z0 = donor.z;
                    donor.x1 = c[0];
                    donor.z1 = c[1];
                    donor.t0 = performance.now();
                    donor.moving = true;
                    kept.push(donor);
                } else {
                    kept.push({
                        code: code, file: file, rank: rank,
                        x: c[0], z: c[1], x0: c[0], z0: c[1], x1: c[0], z1: c[1],
                        t0: performance.now(), moving: false, lift: 0
                    });
                }
            });
            pieces = kept;
        }
    };

    function readFen(fen) {
        var map = {};
        var rows = String(fen || "").split(" ")[0].split("/");
        rows.forEach(function (row, rowIndex) {
            var file = 0;
            for (var i = 0; i < row.length; i++) {
                var ch = row.charAt(i);
                if (ch >= "1" && ch <= "8") file += Number(ch);
                else {
                    map[file + "," + (7 - rowIndex)] = ch;
                    file++;
                }
            }
        });
        return map;
    }
}

function buildProgram(gl) {
    var vs = "attribute vec3 aPos;attribute vec3 aNormal;uniform mat4 uMvp;uniform mat4 uModel;varying vec3 vN;void main(){vN=mat3(uModel)*aNormal;gl_Position=uMvp*vec4(aPos,1.0);}";
    var fs = "precision mediump float;varying vec3 vN;uniform vec3 uColor;void main(){vec3 n=normalize(vN);float d=max(dot(n,normalize(vec3(0.32,1.0,0.42))),0.0);float rim=pow(1.0-max(n.y,0.0),2.0)*0.12;gl_FragColor=vec4(uColor*(0.42+d*0.7)+rim,1.0);}";
    var prog = link(gl, vs, fs);
    return {
        prog: prog,
        pos: gl.getAttribLocation(prog, "aPos"),
        normal: gl.getAttribLocation(prog, "aNormal"),
        mvp: gl.getUniformLocation(prog, "uMvp"),
        model: gl.getUniformLocation(prog, "uModel"),
        color: gl.getUniformLocation(prog, "uColor")
    };
}

function link(gl, vsSrc, fsSrc) {
    var vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSrc);
    gl.compileShader(vs);
    var fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSrc);
    gl.compileShader(fs);
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    return prog;
}

function buildMeshes(gl) {
    function upload(data) {
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        return {buf: buf, count: data.length / 6};
    }
    var p = pawn();
    return {
        square: upload(square()),
        box: upload(box()),
        p: upload(p),
        r: upload(rook()),
        n: upload(knight()),
        b: upload(bishop()),
        q: upload(queen()),
        k: upload(king())
    };
}

function square() {
    return [
        -0.5, 0, -0.5, 0, 1, 0,
        0.5, 0, -0.5, 0, 1, 0,
        0.5, 0, 0.5, 0, 1, 0,
        -0.5, 0, -0.5, 0, 1, 0,
        0.5, 0, 0.5, 0, 1, 0,
        -0.5, 0, 0.5, 0, 1, 0
    ];
}

function box() {
    var f = [
        [-0.5,-0.5,0.5],[0.5,-0.5,0.5],[0.5,0.5,0.5],[-0.5,0.5,0.5],
        [0.5,-0.5,-0.5],[-0.5,-0.5,-0.5],[-0.5,0.5,-0.5],[0.5,0.5,-0.5],
        [-0.5,0.5,0.5],[0.5,0.5,0.5],[0.5,0.5,-0.5],[-0.5,0.5,-0.5],
        [-0.5,-0.5,-0.5],[0.5,-0.5,-0.5],[0.5,-0.5,0.5],[-0.5,-0.5,0.5],
        [0.5,-0.5,0.5],[0.5,-0.5,-0.5],[0.5,0.5,-0.5],[0.5,0.5,0.5],
        [-0.5,-0.5,-0.5],[-0.5,-0.5,0.5],[-0.5,0.5,0.5],[-0.5,0.5,-0.5]
    ];
    var n = [[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[1,0,0],[-1,0,0]];
    var data = [];
    for (var i = 0; i < 6; i++) {
        var a = f[i*4], b = f[i*4+1], c = f[i*4+2], d = f[i*4+3], nn = n[i];
        push(data, a, nn); push(data, b, nn); push(data, c, nn);
        push(data, a, nn); push(data, c, nn); push(data, d, nn);
    }
    return data;
}

function push(data, p, n) { data.push(p[0], p[1], p[2], n[0], n[1], n[2]); }

function lathe(profile, segments) {
    var data = [];
    for (var i = 0; i < profile.length - 1; i++) {
        var y0 = profile[i][0], r0 = profile[i][1];
        var y1 = profile[i+1][0], r1 = profile[i+1][1];
        for (var s = 0; s < segments; s++) {
            var a0 = (s / segments) * Math.PI * 2;
            var a1 = ((s + 1) / segments) * Math.PI * 2;
            var p00 = [Math.cos(a0)*r0, y0, Math.sin(a0)*r0];
            var p10 = [Math.cos(a1)*r0, y0, Math.sin(a1)*r0];
            var p01 = [Math.cos(a0)*r1, y1, Math.sin(a0)*r1];
            var p11 = [Math.cos(a1)*r1, y1, Math.sin(a1)*r1];
            var n0 = [Math.cos(a0), 0, Math.sin(a0)];
            var n1 = [Math.cos(a1), 0, Math.sin(a1)];
            push(data, p00, n0); push(data, p10, n1); push(data, p11, n1);
            push(data, p00, n0); push(data, p11, n1); push(data, p01, n0);
        }
    }
    return data;
}

function pawn() { return lathe([[0,0.22],[0.08,0.24],[0.16,0.18],[0.42,0.14],[0.5,0.2],[0.62,0.2],[0.78,0.08]], 16); }
function rook() { return lathe([[0,0.26],[0.08,0.28],[0.16,0.2],[0.62,0.2],[0.7,0.3],[0.92,0.3],[0.92,0.22]], 16); }
function bishop() { return lathe([[0,0.24],[0.1,0.26],[0.18,0.16],[0.7,0.1],[0.9,0.16],[1.05,0.04]], 16); }
function queen() { return lathe([[0,0.26],[0.1,0.28],[0.18,0.16],[0.72,0.14],[0.86,0.24],[1.02,0.08],[1.12,0.12]], 16); }
function king() { return lathe([[0,0.26],[0.1,0.28],[0.18,0.18],[0.78,0.16],[0.9,0.24],[1.15,0.08],[1.34,0.06]], 18); }
function knight() {
    var data = lathe([[0,0.26],[0.1,0.28],[0.18,0.18],[0.55,0.16]], 16);
    var head = [
        [0.0,0.55,0.05],[0.28,0.7,-0.05],[0.08,1.05,-0.28],
        [0.0,0.55,0.05],[0.08,1.05,-0.28],[-0.16,0.95,-0.05],
        [0.0,0.55,-0.12],[0.08,1.05,-0.28],[0.28,0.7,-0.05]
    ];
    head.forEach(function (p) { data.push(p[0], p[1], p[2], 0.2, 0.8, -0.4); });
    return data;
}

function identity(o) { o.set([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); }
function translate(o, x, y, z) { identity(o); o[12] = x; o[13] = y; o[14] = z; }
function scale(o, x, y, z) { o[0] *= x; o[5] *= y; o[10] *= z; }
function multiply(out, a, b) {
    if (a === out) a = a.slice();
    if (b === out) b = b.slice();
    for (var c = 0; c < 4; c++) {
        for (var r = 0; r < 4; r++) {
            out[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
        }
    }
    return out;
}
function perspective(out, fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2);
    var nf = 1 / (near - far);
    out.set([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,(2*far*near)*nf,0]);
}
function lookAt(out, eye, target, up) {
    var z = norm([eye[0]-target[0], eye[1]-target[1], eye[2]-target[2]]);
    var x = norm(cross(up, z));
    var y = cross(z, x);
    out.set([
        x[0], y[0], z[0], 0,
        x[1], y[1], z[1], 0,
        x[2], y[2], z[2], 0,
        -(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]),
        -(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]),
        -(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]),
        1
    ]);
}
function cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; }
function transform(m, v) {
    var x = m[0]*v[0] + m[4]*v[1] + m[8]*v[2] + m[12]*v[3];
    var y = m[1]*v[0] + m[5]*v[1] + m[9]*v[2] + m[13]*v[3];
    var z = m[2]*v[0] + m[6]*v[1] + m[10]*v[2] + m[14]*v[3];
    var w = m[3]*v[0] + m[7]*v[1] + m[11]*v[2] + m[15]*v[3] || 1;
    return [x/w, y/w, z/w];
}
function invert(out, m) {
    var a = m;
    var s0 = a[0]*a[5]-a[4]*a[1], s1 = a[0]*a[6]-a[4]*a[2], s2 = a[0]*a[7]-a[4]*a[3];
    var s3 = a[1]*a[6]-a[5]*a[2], s4 = a[1]*a[7]-a[5]*a[3], s5 = a[2]*a[7]-a[6]*a[3];
    var c0 = a[8]*a[13]-a[12]*a[9], c1 = a[8]*a[14]-a[12]*a[10], c2 = a[8]*a[15]-a[12]*a[11];
    var c3 = a[9]*a[14]-a[13]*a[10], c4 = a[9]*a[15]-a[13]*a[11], c5 = a[10]*a[15]-a[14]*a[11];
    var det = s0*c5 - s1*c4 + s2*c3 + s3*c2 - s4*c1 + s5*c0;
    if (!det) { identity(out); return out; }
    var invDet = 1 / det;
    out[0] = (a[5]*c5 - a[6]*c4 + a[7]*c3) * invDet;
    out[1] = (-a[1]*c5 + a[2]*c4 - a[3]*c3) * invDet;
    out[2] = (a[13]*s5 - a[14]*s4 + a[15]*s3) * invDet;
    out[3] = (-a[9]*s5 + a[10]*s4 - a[11]*s3) * invDet;
    out[4] = (-a[4]*c5 + a[6]*c2 - a[7]*c1) * invDet;
    out[5] = (a[0]*c5 - a[2]*c2 + a[3]*c1) * invDet;
    out[6] = (-a[12]*s5 + a[14]*s2 - a[15]*s1) * invDet;
    out[7] = (a[8]*s5 - a[10]*s2 + a[11]*s1) * invDet;
    out[8] = (a[4]*c4 - a[5]*c2 + a[7]*c0) * invDet;
    out[9] = (-a[0]*c4 + a[1]*c2 - a[3]*c0) * invDet;
    out[10] = (a[12]*s4 - a[13]*s2 + a[15]*s0) * invDet;
    out[11] = (-a[8]*s4 + a[9]*s2 - a[11]*s0) * invDet;
    out[12] = (-a[4]*c3 + a[5]*c1 - a[6]*c0) * invDet;
    out[13] = (a[0]*c3 - a[1]*c1 + a[2]*c0) * invDet;
    out[14] = (-a[12]*s3 + a[13]*s1 - a[14]*s0) * invDet;
    out[15] = (a[8]*s3 - a[9]*s1 + a[10]*s0) * invDet;
    return out;
}
