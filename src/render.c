// Saltline • CPU rasterizer. All buffers live in a fixed Wasm memory shared with the page.
typedef unsigned int u32;
typedef unsigned char u8;
typedef struct {
    float x, y, z, u, v;
} V;
typedef struct {
    V v[3];
    float r, g, b, mat;
} Tri;
enum { MAX = 1920 * 1200, SKY_W = 2048, SKY_H = 768, TS = 512, TEX_COUNT = 26, TEX_SIZE = 349525 };
static u32 pixels[MAX], tex[TEX_COUNT][TEX_SIZE], sky[SKY_W * SKY_H], light[TS * TS];
static float depth[MAX], azimuth[2048], skew[2048];
static Tri tris[96000];
static int W, H;
static float cx, cy, f, X, Y, Z, si, co, sp, cp, fogR, fogG, fogB, density;
static int gear, inside;
#define API(name) __attribute__((export_name(#name)))
API(data) void *data(int id) {
    if (id == 0)
        return pixels;
    if (id == 1)
        return tris;
    if (id == 2)
        return sky;
    if (id == 3)
        return light;
    if (id == 4)
        return depth;
    if (id == 5)
        return azimuth;
    return tex[id - 6];
}
static inline int min(int a, int b) { return a < b ? a : b; }
static inline int max(int a, int b) { return a > b ? a : b; }
static inline int limit(float v) { return (int)__builtin_fminf(__builtin_fmaxf(0, v), 255.f); }
static inline u32 rgb(float r, float g, float b) {
    return limit(r) | (limit(g) << 8) | (limit(b) << 16) | 0xff000000;
}
static inline int red(u32 c) { return c & 255; }
static inline int grn(u32 c) { return (c >> 8) & 255; }
static inline int blu(u32 c) { return (c >> 16) & 255; }
static inline u32 mix(u32 a, u32 b, u32 k) {
    u32 mask = 0xff00ff;
    return ((((a & mask) * (256 - k) + (b & mask) * k) >> 8) & mask) |
           ((((a & 65280) * (256 - k) + (b & 65280) * k) >> 8) & 65280) | 0xff000000;
}
API(bake) void bake(int id) {
    u32 *src = tex[id];
    for (int w = 512; w >= 2; w >>= 1) {
        u32 *dst = src + w * w;
        for (int y = 0; y < w; y += 2)
            for (int x = 0; x < w; x += 2) {
                int i = y * w + x;
                *dst++ = mix(mix(src[i], src[i + 1], 128), mix(src[i + w], src[i + w + 1], 128), 128);
            }
        src += w * w;
    }
}
API(start)
void start(int w, int h, float x, float y, float z, float s, float c, float s2, float c2, float focal,
           float yaw, int room) {
    W = w;
    H = h;
    cx = w * .5f;
    cy = h * .5f;
    f = focal;
    X = x;
    Y = y;
    Z = z;
    si = s;
    co = c;
    sp = s2;
    cp = c2;
    gear = 0;
    inside = room;
    fogR = room == 1 ? 40 : 159;
    fogG = room == 1 ? 64 : 175;
    fogB = room == 1 ? 77 : 180;
    density = room == 2 ? .0016f : room ? .013f : .009f;
    __builtin_memset(depth, 0, sizeof(depth[0]) * w * h);
    for (int i = 0; i < w; i++) {
        float k = (i - cx) / f;
        skew[i] = 1.f / __builtin_sqrtf(1.f + k * k);
    }
    for (int j = 0; j < h; j++) {
        int base = j * W;
        float diff = (cy - j) / f;
        float ys = diff * cp + sp;
        for (int i = 0; i < w; i++) {
            float angle = ys * skew[i];
            // Compress the last stretch of the sky into the zenith.
            if (angle > .52f)
                angle = .52f + (angle - .52f) / (1.f + 7.4f * (angle - .52f));
            int v = max(0, min(SKY_H - 1, (int)(575 - angle * 875)));
            int u = (int)(azimuth[i] + yaw * 977.848f + 1024) & 2047;
            pixels[base + i] = sky[v * 2048 + u];
        }
    }
}
API(viewmodel) void viewmodel(float focal) {
    gear = 1;
    X = Y = Z = si = sp = 0;
    co = cp = 1;
    f = focal;
    density = 0;
}
// Isolated transparent target for the 3D loadout viewer.
API(studio) void studio(int w, int h, float focal) {
    W = w;
    H = h;
    cx = W * .5f;
    cy = H * .5f;
    inside = 0;
    __builtin_memset(depth, 0, sizeof(depth[0]) * W * H);
    __builtin_memset(pixels, 0, sizeof(pixels[0]) * W * H);
    viewmodel(focal);
}
static inline V lerp(V a, V b, float t) {
    V v = {a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, a.u + (b.u - a.u) * t,
           a.v + (b.v - a.v) * t};
    return v;
}
static void draw(V a, V b, V c, Tri *tr) {
    if (inside != 2 && (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) <= .01f)
        return;
    if (a.y > b.y) {
        V tmp = a;
        a = b;
        b = tmp;
    }
    if (b.y > c.y) {
        V tmp = b;
        b = c;
        c = tmp;
    }
    if (a.y > b.y) {
        V tmp = a;
        a = b;
        b = tmp;
    }
    int lo = max(0, (int)__builtin_ceilf(a.y)), hi = min(H, (int)__builtin_ceilf(c.y));
    if (lo >= hi)
        return;
    float bx = b.x - a.x, cx1 = c.x - a.x, by = b.y - a.y, dy = c.y - a.y;
    float det = bx * dy - cx1 * by;
    if (__builtin_fabsf(det) < 0.035f)
        return;
    float inv = 1.f / det;
    float dxz = ((b.z - a.z) * dy - (c.z - a.z) * by) * inv,
          dxu = ((b.u - a.u) * dy - (c.u - a.u) * by) * inv,
          dxv = ((b.v - a.v) * dy - (c.v - a.v) * by) * inv;
    float dyz = (bx * (c.z - a.z) - cx1 * (b.z - a.z)) * inv,
          dyu = (bx * (c.u - a.u) - cx1 * (b.u - a.u)) * inv,
          dyv = (bx * (c.v - a.v) - cx1 * (b.v - a.v)) * inv;
    int mat = (int)tr->mat;
    u32 *source = tex[mat];
    int deck = (mat == 6);
    float r = tr->r, g = tr->g, bl = tr->b;
    for (int i = lo; i < hi; i++) {
        float t = i - a.y;
        float edge1 = a.x + cx1 * t / dy;
        float edge2 = t < by ? a.x + bx * t / by : b.x + (c.x - b.x) * (i - b.y) / (c.y - b.y);
        int left = max(0, (int)__builtin_ceilf(__builtin_fminf(edge1, edge2)));
        int right = min(W, (int)__builtin_ceilf(__builtin_fmaxf(edge1, edge2)));
        if (right <= left)
            continue;
        float k = left - a.x;
        float z = a.z + dxz * k + dyz * t, uz = a.u + dxu * k + dyu * t, vz = a.v + dxv * k + dyv * t;
        float viewY = (cy - i) / f, front = cp - viewY * sp;
        int row = i * W;
        for (int j = left; j < right;) {
            int count = min(12, right - j);
            float bias = gear ? 50.f : 0;
            if (z + bias <= depth[row + j] &&
                (count == 1 || z + dxz * (count - 1) + bias <= depth[row + j + count - 1])) {
                int n = 1;
                for (; n < count; n++)
                    if (z + dxz * n + bias > depth[row + j + n])
                        break;
                j += n;
                z += dxz * n;
                uz += dxu * n;
                vz += dxv * n;
                continue;
            }
            float l = 1.f / z, u = uz * l, v = vz * l;
            if (mat == 15) {
                float fog = __builtin_fminf(.85f, density * l);
                u32 flat = rgb(255 * r * (1 - fog) + fogR * fog, 255 * g * (1 - fog) + fogG * fog,
                               255 * bl * (1 - fog) + fogB * fog);
                int stop = j + count;
                for (; j < stop; j++, z += dxz) {
                    int p = row + j;
                    if (z + bias > depth[p]) {
                        depth[p] = z + bias;
                        pixels[p] = flat;
                    }
                }
                uz += dxu * count;
                vz += dxv * count;
                continue;
            }
            float slope = __builtin_fmaxf(__builtin_fabsf(dxu - u * dxz) + __builtin_fabsf(dxv - v * dxz),
                                          __builtin_fabsf(dyu - u * dyz) + __builtin_fabsf(dyv - v * dyz)) *
                          l;
            int mip = 0, sz = 512, offset = 0;
            while (slope > 2.2f && mip < 8) {
                slope *= .5f;
                offset += sz * sz;
                sz >>= 1;
                mip++;
            }
            u32 *base = source + offset;
            int mask = sz - 1, sh = 9 - mip;
            // Interpolate in short spans, avoiding extrapolation across the near plane.
            float endZ = z + dxz * (count - 1), endInv = 1.f / endZ,
                  scale = count > 1 ? 1.f / (count - 1) : 0;
            float du = ((uz + dxu * (count - 1)) * endInv - u) * scale,
                  dv = ((vz + dxv * (count - 1)) * endInv - v) * scale;
            float fog = __builtin_fminf(.85f, (mat == 20 ? .0016f : density) * l), rf = r * (1 - fog),
                  gf = g * (1 - fog), bf = bl * (1 - fog);
            float lightX = ((X + 32) + (front * si + (j - cx) / f * co) * l) * 8,
                  lightZ = (Z + (front * co - (j - cx) / f * si) * l) * 8;
            float stepX = 8 * l / f * co, stepZ = -8 * l / f * si;
            int end = j + count;
            for (; j < end; j++, z += dxz, u += du, v += dv, lightX += stepX, lightZ += stepZ) {
                int p = row + j;
                if (z + bias <= depth[p])
                    continue;
                int tx = ((int)(u + 65536) >> mip) & mask, ty = ((int)(v + 65536) >> mip) & mask;
                u32 col = base[(ty << sh) + tx];
                if (mat != 15 && mip == 0 && slope < 1.7f) {
                    int tx2 = (tx + 1) & mask, ty2 = (ty + 1) & mask;
                    u32 kx = (int)(u * 256) & 255, ky = (int)(v * 256) & 255;
                    col = mix(mix(col, base[ty * 512 + tx2], kx),
                              mix(base[ty2 * 512 + tx], base[ty2 * 512 + tx2], kx), ky);
                }
                if (mat == 14) {
                    pixels[p] = mix(pixels[p], 0xff090807, (255 - red(col)) * 6 / 10);
                    continue;
                }
                if (mat == 21) {
                    pixels[p] = mix(pixels[p], 0xfff3f9f5, red(col) * 3 / 5);
                    continue;
                }
                depth[p] = z + bias;
                float R = red(col) * rf, G = grn(col) * gf, B = blu(col) * bf;
                if (deck) {
                    u32 lit = light[(((int)lightZ & 511) << 9) + ((int)lightX & 511)];
                    R *= red(lit) / 160.f;
                    G *= grn(lit) / 160.f;
                    B *= blu(lit) / 160.f;
                    int sample = (int)(2 * (cy + f * sp / cp) - i + (red(col) - 98) * .18f);
                    if (sample > 0 && sample < i) {
                        u32 ref = pixels[sample * W + j];
                        float a = __builtin_fminf(.32f, l * .021f);
                        R += (red(ref) - R) * a;
                        G += (grn(ref) - G) * a;
                        B += (blu(ref) - B) * a;
                    }
                }
                u32 final = rgb(R + fogR * fog, G + fogG * fog, B + fogB * fog);
                if (mat == 20) {
                    float side = (j - cx) / f;
                    float sun = front * si + side * co + .475f * (front * co - side * si);
                    float glint = (red(col) + 12) * .9f / (1 + sun * sun * 34);
                    final = rgb(R + fogR * fog + glint, G + fogG * fog + glint * .52f,
                                B + fogB * fog + glint * .2f);
                    if (l > 72)
                        final = mix(final, pixels[p], limit((l - 72) * 4.8f));
                }
                pixels[p] = final;
            }
            uz += dxu * count;
            vz += dxv * count;
        }
    }
}
API(render) void render(int first, int end) {
    float near = gear ? .018f : .055f;
    for (int i = first; i < end; i++) {
        Tri *tr = tris + i;
        V list[5], tmp[5];
        int bits = 31, needs = 0;
        for (int j = 0; j < 3; j++) {
            V a = tr->v[j];
            float x = a.x - X, z = a.z - Z, y = a.y - Y, flat = x * si + z * co;
            a.x = x * co - z * si;
            a.y = y * cp - flat * sp;
            a.z = flat * cp + y * sp;
            list[j] = a;
            int behind = a.z < near;
            needs |= behind;
            bits &= behind | ((a.x * f < -cx * a.z) << 1) | ((a.x * f > cx * a.z) << 2) |
                    ((a.y * f < -cy * a.z) << 3) | ((a.y * f > cy * a.z) << 4);
        }
        if (bits)
            continue;
        int n = 0;
        if (needs) {
            V prev = list[2];
            for (int j = 0; j < 3; j++) {
                V cur = list[j];
                if ((prev.z < near) != (cur.z < near))
                    tmp[n++] = lerp(prev, cur, (near - prev.z) / (cur.z - prev.z));
                if (cur.z >= near)
                    tmp[n++] = cur;
                prev = cur;
            }
        } else {
            n = 3;
            for (int j = 0; j < n; j++)
                tmp[j] = list[j];
        }
        for (int j = 0; j < n; j++) {
            V a = tmp[j];
            a.z = 1.f / a.z;
            a.x = cx + a.x * f * a.z;
            a.y = cy - a.y * f * a.z;
            a.u *= a.z * 512;
            a.v *= a.z * 512;
            tmp[j] = a;
        }
        draw(tmp[0], tmp[1], tmp[2], tr);
        if (n > 3)
            draw(tmp[0], tmp[2], tmp[3], tr);
    }
}
