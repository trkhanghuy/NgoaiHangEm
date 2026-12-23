"use strict";

/**
 * Hiển thị sân vận động 3D bằng Three.js và tương tác chọn ghế.
 */
(function (app) {
  const { $, SEATS, state, soldSet, isSold, say } = app;

  app.paint = function () {
    const three = state.three;
    if (!three) return;
    const s = soldSet(state.seatMatch);
    const c = new THREE.Color();
    const baseColors = {
      Bắc: 0xff4f5e,
      Nam: 0xff4f5e,
      Đông: 0x00bfa6,
      Tây: 0xffc23d,
    };
    const buyColors = {
      Bắc: 0xe8eaff,
      Nam: 0xe8eaff,
      Đông: 0x00bfa6,
      Tây: 0xffc23d,
    };

    SEATS.forEach((q, i) => {
      c.set(
        state.view !== "ve"
          ? baseColors[q.s]
          : state.selected.has(i)
            ? 0xff4f5e
            : isSold(state.seatMatch, i, s)
              ? 0x55587a
              : buyColors[q.s]
      );
      three.seats.setColorAt(i, c);
    });
    three.seats.instanceColor.needsUpdate = true;
  };

  app.toggleSeat = function (i) {
    if (isSold(state.seatMatch, i, soldSet(state.seatMatch))) {
      return say("buyMsg", "Ghế này đã bán. Hãy chọn ghế sáng màu.");
    }
    if (state.selected.has(i)) {
      state.selected.delete(i);
    } else if (state.selected.size < 6) {
      state.selected.add(i);
    } else {
      return say("buyMsg", "Mỗi lần mua tối đa 6 vé.");
    }
    if (state.selected.size === 1 && !state.hold) {
      state.hold = Date.now() + 300000;
    }
    if (!state.selected.size) state.hold = 0;
    app.paint();
    app.cart();
  };

  app.init3d = function () {
    try {
      const R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      R.setPixelRatio(Math.min(devicePixelRatio, 2));
      $("stage").prepend(R.domElement);

      const S = new THREE.Scene();
      const C = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
      S.add(new THREE.HemisphereLight(0xffffff, 0x334466, 0.85));
      const dl = new THREE.DirectionalLight(0xffffff, 0.5);
      dl.position.set(8, 20, 10);
      S.add(dl);

      const add = (g, c, x, y, z, o) => {
        const m = new THREE.Mesh(
          g,
          new THREE.MeshLambertMaterial(Object.assign({ color: c }, o))
        );
        m.position.set(x, y, z);
        S.add(m);
        return m;
      };

      for (let i = 0; i < 10; i++) {
        add(
          new THREE.BoxGeometry(1.8, 0.1, 12),
          i % 2 ? 0x1f9d5a : 0x25b267,
          -8.1 + i * 1.8,
          0,
          0
        );
      }

      const line = (pts) =>
        S.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(
              pts.map((p) => new THREE.Vector3(p[0], 0.08, p[1]))
            ),
            new THREE.LineBasicMaterial({ color: 0xffffff })
          )
        );
      const rect = (a, b, c, d) =>
        line([
          [a, b],
          [c, b],
          [c, d],
          [a, d],
          [a, b],
        ]);
      rect(-8.6, -5.6, 8.6, 5.6);
      line([
        [0, -5.6],
        [0, 5.6],
      ]);
      rect(-8.6, -3, -6, 3);
      rect(6, -3, 8.6, 3);
      line(
        Array.from({ length: 49 }, (_, i) => [
          1.6 * Math.cos((i * Math.PI) / 24),
          1.6 * Math.sin((i * Math.PI) / 24),
        ])
      );

      for (const x of [-8.8, 8.8]) {
        add(new THREE.BoxGeometry(0.08, 0.9, 0.08), 0xffffff, x, 0.45, -1.2);
        add(new THREE.BoxGeometry(0.08, 0.9, 0.08), 0xffffff, x, 0.45, 1.2);
        add(new THREE.BoxGeometry(0.08, 0.08, 2.48), 0xffffff, x, 0.9, 0);
      }
      for (const [x, z] of [
        [-13, -11],
        [13, -11],
        [-13, 11],
        [13, 11],
      ]) {
        add(new THREE.CylinderGeometry(0.1, 0.16, 8, 8), 0x9aa0c0, x, 4, z);
        add(new THREE.BoxGeometry(1.6, 0.7, 0.3), 0xffffff, x, 8, z, {
          emissive: 0xffffcc,
        }).lookAt(0, 0, 0);
      }

      const seats = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.46, 0.32, 0.42),
        new THREE.MeshLambertMaterial(),
        SEATS.length
      );
      const o = new THREE.Object3D();
      SEATS.forEach((s, i) => {
        o.position.set(s.x, s.y, s.z);
        o.rotation.y = s.rot;
        o.updateMatrix();
        seats.setMatrixAt(i, o.matrix);
      });
      S.add(seats);

      const ball = add(
        new THREE.IcosahedronGeometry(0.45, 1),
        0xffffff,
        0,
        1,
        0,
        { flatShading: true }
      );
      const three = { R, S, C, seats, ball, a: 0.6, p: 0.72, d: 36, drag: null };
      state.three = three;

      const el = R.domElement;
      el.onpointerdown = (e) => {
        three.drag = { x: e.clientX, y: e.clientY, moved: 0 };
        el.setPointerCapture(e.pointerId);
      };
      el.onpointermove = (e) => {
        const d = three.drag;
        if (!d) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        d.moved += Math.abs(dx) + Math.abs(dy);
        three.a -= dx * 0.008;
        three.p = Math.max(0.25, Math.min(1.35, three.p + dy * 0.005));
        d.x = e.clientX;
        d.y = e.clientY;
      };
      el.onpointerup = (e) => {
        const d = three.drag;
        three.drag = null;
        if (!d || d.moved > 8 || state.view !== "ve") return;
        const b = el.getBoundingClientRect();
        const ray = new THREE.Raycaster();
        ray.setFromCamera(
          new THREE.Vector2(
            ((e.clientX - b.left) / b.width) * 2 - 1,
            -((e.clientY - b.top) / b.height) * 2 + 1
          ),
          C
        );
        const hit = ray.intersectObject(seats)[0];
        if (hit) app.toggleSeat(hit.instanceId);
      };
      el.onwheel = (e) => {
        e.preventDefault();
        three.d = Math.max(16, Math.min(60, three.d + e.deltaY * 0.02));
      };

      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      app.paint();

      (function loop(t) {
        const w = $("stage").clientWidth;
        const h = $("stage").clientHeight;
        if (
          el.width !== Math.floor(w * R.getPixelRatio()) ||
          el.height !== Math.floor(h * R.getPixelRatio())
        ) {
          R.setSize(w, h);
          C.aspect = w / h;
          C.updateProjectionMatrix();
        }
        if (state.view !== "ve" && !three.drag && !still) three.a += 0.0025;
        const k = Math.max(1, 1.35 / C.aspect) * three.d;
        C.position.set(
          k * Math.sin(three.a) * Math.cos(three.p),
          k * Math.sin(three.p),
          k * Math.cos(three.a) * Math.cos(three.p)
        );
        C.lookAt(0, 0, 0);
        ball.visible = state.view !== "ve";
        ball.position.y = 0.6 + (still ? 0 : Math.abs(Math.sin((t || 0) / 450)) * 2);
        ball.rotation.x += 0.02;
        R.render(S, C);
        requestAnimationFrame(loop);
      })();
    } catch (e) {
      $("stage").insertAdjacentHTML(
        "afterbegin",
        '<p style="color:#fff;padding:20px">Trình duyệt không hiển thị được 3D. Hãy chọn ghế trong danh sách bên dưới.</p>'
      );
    }
  };
})(window.NHE);
