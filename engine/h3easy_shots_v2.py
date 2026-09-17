# -*- coding: utf-8 -*-
"""三镜提示词 + 批跑入口（media 修复版）"""
import sys
sys.path.insert(0, "E:/WORKBUDDY/Claw/engine")
import h3easy_v2 as v

BASE = v.BASE

STYLE = "画面为 9:16 竖屏，电影级三维动画质感，写实皮肤与织物纹理，青绿色调为主，光影层次自然。"

P1 = ("subject_definitions:\n"
      "<图片1> 是首帧画面：清晨药圃中，身穿深蓝色织金汉服的少女双手捧着一面裂纹泛青光的青铜古镜。\n"
      "<图片2> 是这位少女的脸部身份参考：她的脸型、五官、年龄感、黑色双丫髻与金饰必须与<图片2>完全一致。\n"
      "<图片3> 是药圃场景的环境参考：木质药架、竹篱、晨雾与青绿色调。\n"
      "motion:\n"
      "少女双手把铜镜缓缓举高，镜面裂纹中的青绿色光芒逐渐变亮并缓慢流动，晨雾在背景中缓缓飘动，她的发丝与薄纱外袍被晨风轻轻拂动。\n"
      "camera:\n"
      "镜头轻微下压后趋于稳定，缓慢小幅推近，画面平稳。\n" + STYLE)

P2 = ("subject_definitions:\n"
      "<图片1> 是首帧画面：清晨药圃中，少女双手举着铜镜对准自己，闭眼微笑。\n"
      "<图片2> 是这位少女的脸部身份参考：她的脸型、五官、年龄感、黑色双丫髻与金饰必须与<图片2>完全一致。\n"
      "<图片3> 是药圃场景的环境参考：木质药架、竹篱、晨雾与青绿色调。\n"
      "motion:\n"
      "少女闭着眼睛露出灿烂的微笑，头部缓缓向右侧微微一歪，发丝与薄纱外袍被晨风轻轻吹动，随后她睁开眼睛看向镜面，眼中映出淡淡青光。\n"
      "camera:\n"
      "镜头缓慢匀速推近至胸上景，画面稳定。\n" + STYLE)

P3 = ("subject_definitions:\n"
      "<图片1> 是首帧画面：青铜古镜的镜面特写，镜中云海翻涌，一位银鳞铠甲剑修的背影立于云海之上。\n"
      "<图片2> 是这位银鳞铠甲剑修的身份参考：他的铠甲形制、银鳞纹理、身形比例必须与<图片2>完全一致。\n"
      "<图片3> 是镜面与云海的视觉风格参考：裂纹青铜镜面泛青光，云海白茫茫气势磅礴。\n"
      "motion:\n"
      "镜面中云海剧烈翻涌流动，银鳞铠甲剑修的背影挥剑横扫，剑身寒光一闪，镜面裂纹中的青光随之脉冲闪烁。\n"
      "camera:\n"
      "镜头缓慢推进镜面内部，画面稳定。\n" + STYLE)


shots = {
    "s01": ("ep1h3v2-s01", f"{BASE}/docs/assets/_web/f-ep1-01.jpg",
            f"{BASE}/moodboard/v3-face.jpg", f"{BASE}/docs/assets/_web/s01-scene.jpg", P1),
    "s02": ("ep1h3v2-s02", f"{BASE}/docs/assets/_web/f-ep1-02.jpg",
            f"{BASE}/moodboard/v3-face.jpg", f"{BASE}/docs/assets/_web/s01-scene.jpg", P2),
    "s03": ("ep1h3v2-s03", f"{BASE}/docs/assets/_web/f-ep1-03.jpg",
            f"{BASE}/moodboard/v4-face.jpg", f"{BASE}/docs/assets/_web/s03-scene.jpg", P3),
}


def main():
    which = sys.argv[1] if len(sys.argv) > 1 else "s01"
    tag, r1, r2, r3, prompt = shots[which]
    v.run_shot(tag, r1, r2, r3, prompt)


if __name__ == "__main__":
    main()
