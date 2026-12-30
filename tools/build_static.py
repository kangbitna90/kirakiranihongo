# -*- coding: utf-8 -*-
"""kirakiranihongo 정적 페이지 생성기

  data/index.js, data/k/*.js, data/pics.js, parts.js 를 읽어
  k/{한자}/index.html 2,136장, 소개·문의·개인정보처리방침·이용약관 4장,
  robots.txt, sitemap.xml 을 다시 만든다.

  실행:  python tools/build_static.py            (전체)
         python tools/build_static.py kanji 枠   (한 글자만)
"""
import json, glob, os, re, sys, html, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://kirakiranihongo.com'
TODAY = '2026-12-03'


def style_v():
    """정적 페이지가 가리킬 style.css 캐시 표기.

    정본은 대문(index.html)의 `style.css?v=` 값이다. 여기에 날짜를 직접 적어 두면
    대문만 새 표기로 올라간 뒤 이 스크립트를 다시 돌릴 때 2,136장이 한꺼번에 옛 표기로
    되돌아가, 이용자 브라우저에 옛 디자인이 남는다. 그래서 대문에서 읽어 온다.
    """
    try:
        s = open(f'{ROOT}/index.html', encoding='utf-8').read()
    except FileNotFoundError:
        return '20261217v'
    m = re.search(r'style\.css\?v=([0-9A-Za-z]+)', s)
    return m.group(1) if m else '20261217v'


V = style_v()

# 연상 그림을 새 그림으로 바꾼 글자만 그림 주소에 캐시 표기를 붙인다.
# 그림 파일 이름이 글자 코드(img/67a0.webp)라 그대로 두면 브라우저 캐시에 옛 그림이 남는다.
# 그림을 바꾼 날 여기에 한 줄 추가하고 스크립트를 다시 돌린다.  예) '枠': '20261217l'
IMG_V = {
    '王': '20261231k',
    '朝': '20261229m',
    '強': '20261229l',
    '台': '20261229l',
    '遵': '20261229l',
    '祈': '20261229l',
    '義': '20261229l',
    '亭': '20261229k',
    '死': '20261229j',
    '天': '20261229j',
    '九': '20261229j',
    '屈': '20261229j',
    '峡': '20261229j',
    '似': '20261229j',
    '南': '20261229j',
    '串': '20261229j',
    '争': '20261229j',
    '亡': '20261229j',
    '共': '20261229j',
    '冬': '20261229j',
    '千': '20261229j',
    '参': '20261229j',
    '右': '20261229j',
    '名': '20261229j',
    '呼': '20261229j',
    '喝': '20261229j',
    '奉': '20261229j',
    '奥': '20261229j',
    '寸': '20261229j',
    '寿': '20261229j',
    '岬': '20261229j',
    '峠': '20261229j',
    '幽': '20261229j',
    '延': '20261229j',
    '悟': '20261229j',
    '慮': '20261229j',
    '憩': '20261229j',
    '扱': '20261229j',
    '拡': '20261229j',
    '晴': '20261229j',
    '暑': '20261229j',
    '暗': '20261229j',
    '栃': '20261229j',
    '桜': '20261229j',
    '桟': '20261229j',
    '欲': '20261229j',
    '止': '20261229j',
    '夢': '20261229h',
    '流': '20261229h',
    '炉': '20261229h',
    '毒': '20261229h',
    '海': '20261229h',
    '激': '20261229h',
    '瀬': '20261229h',
    '燃': '20261229h',
    '繭': '20261229h',
    '膚': '20261229h',
    '蛇': '20261229h',
    '酔': '20261229f',
    '渓': '20261229e',
    '飽': '20261229e',
    '祝': '20261228k',
    '克': '20261228k',
    '主': '20261228k',
    '揺': '20261228k',
    '廷': '20261228k',
    '繕': '20261228k',
    '戴': '20261228k',
    '烈': '20261228k',
    '妊': '20261228k',
    '娘': '20261228k',
    '郎': '20261228k',
    '朗': '20261228k',
    '騰': '20261228k',
    '塾': '20261228k',
    '忘': '20261228k',
    '憶': '20261228k',
    '減': '20261228k',
    '肌': '20261228k',
    '鈴': '20261228k',
    '摘': '20261228k',
    '促': '20261228k',
    '抗': '20261228k',
    '崩': '20261228k',
    '刊': '20261228k',
    '忠': '20261228k',
    '剣': '20261228k',
    '聴': '20261228k',
    '偏': '20261228k',
    '猿': '20261228k',
    '恩': '20261228k',
    '儀': '20261228k',
    '惑': '20261228k',
    '踊': '20261228k',
    '幅': '20261228k',
    '固': '20261228k',
    '故': '20261228k',
    '他': '20261228k',
    '伸': '20261228k',
    '墾': '20261228k',
    '掲': '20261228k',
    '済': '20261228k',
    '触': '20261228k',
    '震': '20261228k',
    '望': '20261228k',
    '頭': '20261228k',
    # 아래 기존 항목(2026-12-16~21) 가운데 2026-12-28 773장에 든 글자는 아래 773장 목록의 20261228b가 덮어쓴다.
    '土': '20261229i',
    '寺': '20261221q',
    '絡': '20261221u',
    '哺': '20261221t',
    '捕': '20261221t',
    '舗': '20261221t',
    '補': '20261221t',
    # 2026-12-28 연상 그림 773장 일괄 교체 (feat/replace-773-images-20261228, 캐시 20261228b)
    # 그중 465장(새 461 + 확정 수정본 13, 2026-12-28 완전체)은 feat/final-461-and-fixes-20261228에서 20261228c로 다시 교체
    '𠮟': '20261228b',
    '代': '20261228b',
    '伝': '20261228b',
    '伴': '20261228c',
    '住': '20261228b',
    '佳': '20261228b',
    '侍': '20261228b',
    '修': '20261228b',
    '俳': '20261228b',
    '個': '20261228b',
    '倍': '20261228b',
    '借': '20261228b',
    '値': '20261228b',
    '偉': '20261228b',
    '債': '20261228b',
    '僧': '20261228b',
    '元': '20261228b',
    '党': '20261228b',
    '円': '20261228b',
    '冠': '20261228b',
    '准': '20261229b',
    '凍': '20261228b',
    '刑': '20261228b',
    '券': '20261228b',
    '劣': '20261228b',
    '助': '20261228b',
    '努': '20261228b',
    '勇': '20261228b',
    '勉': '20261228b',
    '募': '20261228b',
    '勧': '20261228b',
    '匿': '20261228b',
    '博': '20261228b',
    '叙': '20261228b',
    '可': '20261228b',
    '史': '20261228b',
    '各': '20261228b',
    '吟': '20261228b',
    '否': '20261228b',
    '周': '20261228b',
    '呪': '20261228b',
    '唆': '20261228b',
    '唇': '20261228b',
    '唯': '20261228b',
    '喪': '20261228b',
    '営': '20261228b',
    '嘆': '20261228b',
    '嘱': '20261228b',
    '噴': '20261228b',
    '囲': '20261228b',
    '園': '20261228b',
    '地': '20261228b',
    '坊': '20261228b',
    '坑': '20261228b',
    '塔': '20261228b',
    '墓': '20261228b',
    '増': '20261228b',
    '壇': '20261228b',
    '変': '20261228b',
    '失': '20261228b',
    '奇': '20261228b',
    '奈': '20261228b',
    '妖': '20261228b',
    '妙': '20261228b',
    '妥': '20261228b',
    '姉': '20261228b',
    '始': '20261228b',
    '姻': '20261228b',
    '媛': '20261228b',
    '嫌': '20261228b',
    '存': '20261228b',
    '宙': '20261228b',
    '宵': '20261228b',
    '属': '20261228b',
    '帥': '20261228b',
    '常': '20261228b',
    '幕': '20261228b',
    '序': '20261228b',
    '底': '20261228b',
    '庶': '20261228b',
    '康': '20261228b',
    '弾': '20261228b',
    '彙': '20261228b',
    '彰': '20261228b',
    '往': '20261228b',
    '待': '20261228b',
    '復': '20261228b',
    '必': '20261228b',
    '急': '20261228b',
    '怪': '20261228b',
    '恨': '20261228b',
    '息': '20261228b',
    '悠': '20261228b',
    '悲': '20261228b',
    '情': '20261228b',
    '惜': '20261228b',
    '想': '20261228b',
    '愉': '20261228b',
    '慎': '20261228b',
    '慨': '20261228b',
    '憤': '20261228b',
    '憲': '20261228b',
    '懇': '20261228b',
    '成': '20261228b',
    '我': '20261228b',
    '戦': '20261228b',
    '房': '20261228b',
    '所': '20261228b',
    '抜': '20261228b',
    '押': '20261228b',
    '抽': '20261228b',
    '拉': '20261228b',
    '拓': '20261228b',
    '拘': '20261228b',
    '拙': '20261228b',
    '招': '20261228b',
    '拭': '20261228b',
    '持': '20261229m',
    '捉': '20261228b',
    '据': '20261228b',
    '排': '20261228b',
    '推': '20261228b',
    '措': '20261228b',
    '援': '20261228b',
    '損': '20261228b',
    '搭': '20261228b',
    '摩': '20261228b',
    '撲': '20261228b',
    '救': '20261228b',
    '早': '20261228b',
    '昭': '20261228b',
    '晶': '20261228b',
    '暫': '20261228b',
    '替': '20261228b',
    '村': '20261228b',
    '枝': '20261228b',
    '査': '20261228b',
    '校': '20261228b',
    '核': '20261228b',
    '格': '20261228b',
    '桑': '20261228b',
    '椎': '20261228b',
    '模': '20261228c',
    '次': '20261228b',
    '歯': '20261228b',
    '残': '20261228b',
    '殖': '20261228b',
    '殺': '20261228b',
    '毎': '20261228b',
    '汎': '20261228b',
    '池': '20261228b',
    '沈': '20261228b',
    '油': '20261228b',
    '沼': '20261228b',
    '法': '20261228b',
    '波': '20261228b',
    '注': '20261228b',
    '泰': '20261228b',
    '洋': '20261228b',
    '津': '20261228b',
    '活': '20261228b',
    '浦': '20261228b',
    '浪': '20261228b',
    '浸': '20261228b',
    '消': '20261228b',
    '混': '20261228b',
    '渦': '20261228b',
    '湿': '20261228b',
    '溝': '20261228b',
    '漫': '20261228b',
    '漸': '20261228b',
    '点': '20261228b',
    '焦': '20261228b',
    '版': '20261228b',
    '特': '20261228b',
    '状': '20261228b',
    '狙': '20261228b',
    '球': '20261228b',
    '理': '20261228b',
    '琴': '20261228b',
    '璃': '20261228b',
    '璧': '20261228b',
    '産': '20261228b',
    '略': '20261228b',
    '症': '20261228b',
    '痘': '20261228b',
    '痛': '20261228b',
    '痢': '20261228b',
    '痩': '20261228b',
    '癖': '20261228b',
    '百': '20261228b',
    '盆': '20261228b',
    '盲': '20261228b',
    '眼': '20261228b',
    '睡': '20261228b',
    '睦': '20261228b',
    '瞳': '20261228b',
    '短': '20261228b',
    '砲': '20261228b',
    '磁': '20261228b',
    '祖': '20261228b',
    '禅': '20261228c',
    '租': '20261228b',
    '税': '20261228b',
    '稚': '20261228b',
    '稽': '20261228b',
    '穂': '20261228b',
    '積': '20261228b',
    '答': '20261228b',
    '箇': '20261228b',
    '粗': '20261228b',
    '精': '20261228b',
    '紅': '20261228b',
    '純': '20261228b',
    '紫': '20261228b',
    '細': '20261228b',
    '組': '20261228b',
    '給': '20261228b',
    '緯': '20261228b',
    '績': '20261228b',
    '聖': '20261228b',
    '肩': '20261228b',
    '肪': '20261228b',
    '肯': '20261228b',
    '胎': '20261228b',
    '胴': '20261228b',
    '脇': '20261228b',
    '膜': '20261229b',
    '膝': '20261228b',
    '舷': '20261228b',
    '芝': '20261228b',
    '芽': '20261228b',
    '茨': '20261228b',
    '藤': '20261228b',
    '虜': '20261228b',
    '虹': '20261228b',
    '衛': '20261228b',
    '衡': '20261228b',
    '袋': '20261228b',
    '袖': '20261228b',
    '被': '20261228b',
    '複': '20261228b',
    '覧': '20261228b',
    '訂': '20261228b',
    '訪': '20261228b',
    '詣': '20261228b',
    '詩': '20261228b',
    '詰': '20261228b',
    '説': '20261228b',
    '誰': '20261228b',
    '請': '20261228b',
    '諭': '20261228b',
    '諾': '20261228b',
    '謀': '20261228b',
    '謙': '20261228b',
    '謡': '20261228b',
    '謹': '20261228b',
    '識': '20261228b',
    '譜': '20261228b',
    '議': '20261228b',
    '貞': '20261228b',
    '財': '20261228b',
    '貢': '20261229b',
    '貨': '20261228b',
    '費': '20261228b',
    '貼': '20261228b',
    '貿': '20261228b',
    '賀': '20261228b',
    '賜': '20261228b',
    '賠': '20261228b',
    '購': '20261228b',
    '赴': '20261228b',
    '距': '20261228b',
    '践': '20261228b',
    '踪': '20261228b',
    '転': '20261228b',
    '軽': '20261228b',
    '輝': '20261228b',
    '辱': '20261228b',
    '迫': '20261228b',
    '途': '20261228b',
    '通': '20261228b',
    '造': '20261228b',
    '遂': '20261228b',
    '遍': '20261228b',
    '過': '20261228b',
    '違': '20261228b',
    '避': '20261228b',
    '邦': '20261228b',
    '郊': '20261228b',
    '部': '20261228b',
    '酢': '20261228b',
    '酬': '20261228b',
    '酸': '20261228b',
    '醜': '20261228b',
    '鈍': '20261228b',
    '銀': '20261228b',
    '錯': '20261228b',
    '鎮': '20261228b',
    '鏡': '20261228b',
    '閲': '20261228b',
    '阻': '20261228b',
    '雅': '20261228b',
    '雌': '20261228b',
    '離': '20261228b',
    '雰': '20261228b',
    '零': '20261228b',
    '頂': '20261229b',
    '項': '20261228b',
    '頼': '20261228b',
    '餌': '20261228b',
    '齢': '20261228b',
    '丈': '20261228c',
    '且': '20261228c',
    '丙': '20261228c',
    '久': '20261228c',
    '乏': '20261228c',
    '予': '20261228c',
    '亜': '20261228c',
    '仁': '20261228c',
    '今': '20261228c',
    '以': '20261228c',
    '伏': '20261228c',
    '価': '20261228c',
    '侵': '20261228c',
    '候': '20261228c',
    '倣': '20261228c',
    '倫': '20261228c',
    '倹': '20261228c',
    '健': '20261228c',
    '偽': '20261228c',
    '傑': '20261228c',
    '僅': '20261228c',
    '儒': '20261228c',
    '優': '20261228c',
    '兄': '20261228c',
    '兆': '20261228c',
    '免': '20261228c',
    '兵': '20261228c',
    '具': '20261228c',
    '典': '20261228c',
    '再': '20261228c',
    '冗': '20261228c',
    '写': '20261228c',
    '冥': '20261228c',
    '凄': '20261228c',
    '凡': '20261228c',
    '処': '20261228c',
    '凶': '20261228c',
    '列': '20261228c',
    '到': '20261228c',
    '刹': '20261228c',
    '刺': '20261228c',
    '刻': '20261228c',
    '前': '20261228c',
    '剰': '20261228c',
    '効': '20261228c',
    '劾': '20261228c',
    '勝': '20261228c',
    '勢': '20261228c',
    '勲': '20261228c',
    '区': '20261228c',
    '卑': '20261228c',
    '卓': '20261228c',
    '却': '20261228c',
    '厘': '20261228c',
    '叔': '20261229d',
    '叫': '20261228c',
    '号': '20261228c',
    '吐': '20261228c',
    '向': '20261228c',
    '君': '20261228c',
    '含': '20261228c',
    '吸': '20261228c',
    '吹': '20261228c',
    '呉': '20261228c',
    '命': '20261228c',
    '咲': '20261228c',
    '員': '20261228c',
    '唄': '20261228c',
    '唐': '20261228c',
    '唱': '20261228c',
    '唾': '20261228c',
    '商': '20261228c',
    '喉': '20261228c',
    '喩': '20261228c',
    '喫': '20261228c',
    '嗅': '20261228c',
    '器': '20261228c',
    '嚇': '20261228c',
    '坂': '20261228c',
    '坪': '20261228c',
    '垣': '20261228c',
    '基': '20261228c',
    '埼': '20261228c',
    '報': '20261228c',
    '塚': '20261228c',
    '塞': '20261228c',
    '境': '20261228c',
    '士': '20261228c',
    '声': '20261228c',
    '壱': '20261228c',
    '奔': '20261228c',
    '奨': '20261228c',
    '奮': '20261228k',
    '奴': '20261228c',
    '如': '20261228c',
    '妄': '20261228c',
    '妨': '20261228c',
    '姿': '20261228c',
    '婚': '20261228c',
    '嫁': '20261228c',
    '嫡': '20261228c',
    '孔': '20261228c',
    '孤': '20261228c',
    '宅': '20261228c',
    '宇': '20261228c',
    '守': '20261228c',
    '完': '20261228c',
    '宛': '20261228c',
    '宜': '20261228c',
    '害': '20261228c',
    '寛': '20261228c',
    '察': '20261228c',
    '寧': '20261228c',
    '専': '20261228c',
    '将': '20261228c',
    '尉': '20261228c',
    '尚': '20261228c',
    '尻': '20261228c',
    '尽': '20261228c',
    '尿': '20261228c',
    '岡': '20261228c',
    '巧': '20261228c',
    '己': '20261228c',
    '希': '20261229e',
    '幣': '20261228c',
    '幸': '20261228c',
    '幾': '20261228c',
    '度': '20261228c',
    '座': '20261228c',
    '廉': '20261228c',
    '弁': '20261228c',
    '弊': '20261228c',
    '式': '20261228c',
    '弐': '20261228c',
    '弧': '20261228c',
    '当': '20261228c',
    '形': '20261228c',
    '役': '20261228c',
    '徒': '20261228c',
    '志': '20261228c',
    '応': '20261228c',
    '念': '20261228c',
    '怒': '20261228c',
    '怖': '20261228c',
    '怨': '20261228c',
    '恣': '20261228c',
    '恥': '20261228c',
    '恵': '20261228c',
    '患': '20261228c',
    '惧': '20261229e',
    '惨': '20261228c',
    '愛': '20261228c',
    '感': '20261228c',
    '慄': '20261228c',
    '慌': '20261228c',
    '慶': '20261228c',
    '憎': '20261228c',
    '戚': '20261228c',
    '戯': '20261228c',
    '払': '20261228c',
    '抄': '20261228c',
    '択': '20261228c',
    '抱': '20261228c',
    '拒': '20261228c',
    '拠': '20261228c',
    '挟': '20261228c',
    '振': '20261228c',
    '捗': '20261228c',
    '捜': '20261228c',
    '捻': '20261228c',
    '探': '20261228c',
    '提': '20261228c',
    '握': '20261228c',
    '携': '20261228c',
    '摂': '20261228c',
    '摯': '20261228c',
    '撤': '20261228c',
    '擁': '20261228c',
    '操': '20261228c',
    '放': '20261228c',
    '政': '20261228c',
    '敗': '20261228c',
    '整': '20261228c',
    '敵': '20261228c',
    '文': '20261228e',  # 2026-12-28 文 단독 교체 (feat/replace-bun-6587-20261228)
    '斎': '20261228c',
    '斑': '20261228c',
    '斜': '20261228c',
    '斥': '20261228c',
    '方': '20261228c',
    '施': '20261228c',
    '旗': '20261228c',
    '既': '20261228c',
    '旧': '20261228c',
    '星': '20261228c',
    '暦': '20261228c',
    '暴': '20261228c',
    '曖': '20261228c',
    '曲': '20261228c',
    '更': '20261228c',
    '曹': '20261228c',
    '曽': '20261228c',
    '最': '20261228k',
    '服': '20261228c',
    '朕': '20261228c',
    '枠': '20261228c',
    '架': '20261228c',
    '柄': '20261228c',
    '某': '20261228c',
    '柳': '20261228c',
    '梗': '20261228c',
    '棟': '20261228c',
    '検': '20261228c',
    '極': '20261228c',
    '楷': '20261228c',
    '概': '20261228c',
    '標': '20261228c',
    '権': '20261228c',
    '橋': '20261228c',
    '欧': '20261228c',
    '歓': '20261228c',
    '正': '20261228c',
    '歳': '20261228c',
    '歴': '20261228c',
    '殊': '20261228c',
    '殴': '20261228c',
    '毛': '20261228c',
    '求': '20261228c',
    '沢': '20261228c',
    '河': '20261228c',
    '治': '20261228c',
    '況': '20261228c',
    '泌': '20261228c',
    '洪': '20261228c',
    '派': '20261228c',
    '淫': '20261228c',
    '添': '20261228c',
    '測': '20261228c',
    '準': '20261228c',
    '溶': '20261228c',
    '滑': '20261228c',
    '滞': '20261228c',
    '滴': '20261228c',
    '漂': '20261228c',
    '潟': '20261228c',
    '無': '20261228c',
    '然': '20261228c',
    '熱': '20261228c',
    '燥': '20261228c',
    '爆': '20261228c',
    '爪': '20261228c',
    '父': '20261228c',
    '牙': '20261228c',
    '牲': '20261228c',
    '犠': '20261228c',
    '狂': '20261228c',
    '猶': '20261228c',
    '獄': '20261228c',
    '玄': '20261228k',
    '率': '20261228c',
    '班': '20261228c',
    '瑠': '20261228c',
    '環': '20261228c',
    '甚': '20261228c',
    '番': '20261228c',
    '異': '20261228c',
    '畿': '20261228c',
    '痕': '20261228c',
    '痴': '20261228c',
    '瘍': '20261228c',
    '療': '20261228c',
    '発': '20261228c',
    '登': '20261228c',
    '的': '20261228c',
    '皮': '20261228c',
    '皿': '20261228c',
    '盛': '20261228c',
    '直': '20261228c',
    '省': '20261228c',
    '県': '20261228c',
    '督': '20261228c',
    '破': '20261228c',
    '硝': '20261228c',
    '社': '20261228c',
    '祥': '20261228c',
    '票': '20261228c',
    '秩': '20261228c',
    '窯': '20261228c',
    '章': '20261228c',
    '童': '20261228c',
    '等': '20261228c',
    '策': '20261228c',
    '管': '20261228c',
    '箱': '20261228c',
    '築': '20261228k',
    '篤': '20261228c',
    '簿': '20261228c',
    '粉': '20261228c',
    '粋': '20261228c',
    '粛': '20261228c',
    '粧': '20261228c',
    '約': '20261228c',
    '紋': '20261228c',
    '納': '20261228k',
    '紛': '20261228c',
    '索': '20261228c',
    '結': '20261228c',
    '絶': '20261228c',
    '網': '20261228c',
    '総': '20261228c',
    '縁': '20261228c',
    '縦': '20261228c',
    '繊': '20261228c',
    '繰': '20261228f',
    '罷': '20261228c',
    '美': '20261228c',
    '羞': '20261228l',
    '翁': '20261228c',
    '翌': '20261228c',
    '翻': '20261228c',
    '耗': '20261228c',
    '職': '20261228c',
    '肖': '20261228c',
    '肘': '20261228c',
    '股': '20261228c',
    '胃': '20261228c',
    '胆': '20261228c',
    '能': '20261228c',
    '脅': '20261228c',
    '脈': '20261228c',
    '脊': '20261228c',
    '腫': '20261228c',
    '腰': '20261228c',
    '腸': '20261228c',
    '腹': '20261228c',
    '腺': '20261228c',
    '膨': '20261228c',
    '臆': '20261228c',
    '臨': '20261228c',
    '船': '20261228c',
    '良': '20261228c',
    '色': '20261228k',
    '芸': '20261228c',
    '苛': '20261228c',
    '苦': '20261228c',
    '茂': '20261228c',
    '荘': '20261228c',
    '荷': '20261228c',
    '萎': '20261228c',
    '著': '20261228c',
    '葛': '20261228c',
    '蓄': '20261228c',
    '蔑': '20261228c',
    '薄': '20261228c',
    '藩': '20261228c',
    '藻': '20261228c',
    '虚': '20261228c',
    '虞': '20261228c',
    '蛮': '20261228c',
    '融': '20261228c',
    '衆': '20261228c',
    '術': '20261228c',
    '街': '20261228c',
    '衰': '20261228c',
    '襲': '20261228c',
    '覇': '20261228c',
    '訃': '20261228c',
    '記': '20261228c',
    '許': '20261228c',
    '証': '20261228c',
    '詐': '20261228c',
    '評': '20261228c',
    '詞': '20261228c',
    '詠': '20261228c',
    '話': '20261228c',
    '該': '20261228c',
    '誉': '20261228c',
    '誌': '20261228c',
    '認': '20261228c',
    '語': '20261228c',
    '誠': '20261228c',
    '読': '20261228c',
    '調': '20261228c',
    '論': '20261228c',
    '諦': '20261228c',
    '謎': '20261228c',
    '講': '20261228c',
    '警': '20261228c',
    '豊': '20261228c',
    '豪': '20261228c',
    '貌': '20261228c',
    '貫': '20261228c',
    '責': '20261228c',
    '賄': '20261228c',
    '資': '20261228c',
    '賢': '20261228c',
    '起': '20261228c',
    '趣': '20261228c',
    '躍': '20261228c',
    '軒': '20261228c',
    '載': '20261228c',
    '輩': '20261228c',
    '輸': '20261228c',
    '轄': '20261228c',
    '辣': '20261228c',
    '辺': '20261228c',
    '迅': '20261228c',
    '述': '20261228c',
    '退': '20261228c',
    '逃': '20261228c',
    '逆': '20261228c',
    '逓': '20261228c',
    '逝': '20261228c',
    '速': '20261228c',
    '逮': '20261228c',
    '達': '20261228c',
    '適': '20261228c',
    '那': '20261228c',
    '郵': '20261228c',
    '酷': '20261228c',
    '醒': '20261228c',
    '釈': '20261228c',
    '野': '20261228c',
    '鉛': '20261228c',
    '鉢': '20261228c',
    '錮': '20261228c',
    '録': '20261228c',
    '鍵': '20261228c',
    '鎖': '20261228c',
    '限': '20261228c',
    '除': '20261228c',
    '陳': '20261228c',
    '険': '20261228c',
    '隔': '20261228c',
    '際': '20261228c',
    '隷': '20261228c',
    '雄': '20261228c',
    '霊': '20261228c',
    '霧': '20261228c',
    '静': '20261228c',
    '韓': '20261228c',
    '韻': '20261228c',
    '頃': '20261228c',
    '須': '20261228c',
    '頓': '20261228c',
    '領': '20261228c',
    '頻': '20261228c',
    '題': '20261228c',
    '額': '20261228c',
    '顎': '20261228c',
    '顕': '20261228c',
    '駅': '20261228c',
    '骸': '20261228c',
    '髪': '20261228c',
    '鬼': '20261228c',
    '魅': '20261228c',
    '魔': '20261228c',
    '鳴': '20261228c',
    '麗': '20261228c',
    '黙': '20261228c',
    '鼻': '20261228c',
}

# ---------- 데이터 적재 ----------
def load():
    s = open(f'{ROOT}/data/index.js', encoding='utf-8').read()
    K = json.loads(s[s.index('['):s.rindex(']')+1])
    p = open(f'{ROOT}/data/pics.js', encoding='utf-8').read()
    PIC = json.loads(p[p.index('{', p.index('window.PIC')):p.rindex('}')+1])
    pp = open(f'{ROOT}/parts.js', encoding='utf-8').read()
    P = json.loads(pp[pp.index('{', pp.index('window.P')):pp.rindex('}')+1])
    D = {}
    for f in sorted(glob.glob(f'{ROOT}/data/k/*.js')):
        t = open(f, encoding='utf-8').read().strip()
        t = t[t.index('(')+1:t.rindex(')')]
        d = json.loads(t)
        D[d['c']] = d
    return K, PIC, P, D

K, PIC, P, D = load()
BY = {r[0]: i for i, r in enumerate(K)}
import subprocess  # os.popen + 2>/dev/null 은 윈도우에서 실패해 음성이 통째로 빠졌다
AUDIO = set(subprocess.run(['git', '-C', ROOT, 'ls-tree', '-r', 'HEAD', '--name-only', 'audio'], capture_output=True, text=True).stdout.split())
assert AUDIO, '음성 파일 목록을 읽지 못했습니다 (git 저장소 안에서 실행하세요)'

def fnv36(text: str) -> str:
    n = 0xcbf29ce484222325
    for b in text.encode('utf-8'):
        n ^= b
        n = (n * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    if n == 0:
        n = 1
    # base36
    out = ''
    while n:
        n, r = divmod(n, 36)
        out = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + out
    return out

def _audio_versions():
    """app.js 가 같은 경로에 덮어쓴 음성에 붙이는 캐시 버전(AV·AW·AX… 세트)을 그대로 읽어 온다.
    고정 페이지도 같은 ?v= 를 붙여야 예전에 들은 기기가 옛 소리를 계속 내지 않는다."""
    js = open(os.path.join(ROOT, 'app.js'), encoding='utf-8').read()
    ver = {}
    # 앞에 나온 조건이 먼저 적용되므로 뒤에서부터 채워 앞의 것이 덮어쓰게 한다
    for name, v in reversed(re.findall(r"(\w+)\.has\(h\) \? '\?v=(\w+)'", js)):
        m = re.search(r'const %s = new Set\(\[(.*?)\]\)' % name, js, re.S)
        for h in re.findall(r"'(\w+)'", m.group(1)) if m else []:
            ver[h] = v
    return ver

AUDIO_VER = _audio_versions()

def audio_path(key):
    h = fnv36(key)
    path = f'audio/{h[:2]}/{h}.mp3'
    if path not in AUDIO:
        return None
    return path + ('?v=' + AUDIO_VER[h] if h in AUDIO_VER else '')

# ---------- 텍스트 도우미 ----------
def esc(s):
    return html.escape(str(s), quote=True)

KJ = None
def escKo(s):
    s = esc(s)
    s = s.replace(chr(0x2060), '')
    s = re.sub('([^\\s(])[(](?=[^)]{0,8}[)])', lambda m: m.group(1) + chr(0x2060) + '(', s)  # 月(달): 글자와 여는 괄호 사이에서 끊지 않는다
    s = re.sub('[)](?=[가-힣])', ')' + chr(0x2060), s)
    s = re.sub('([」』’”])(?=[가-힣])', lambda m: m.group(1) + chr(0x2060), s)  # 「虎」를: 조사가 혼자 다음 줄로 떨어지지 않게
    return s

KW = re.compile(r'[ァ-ヶー・]{2,}')
def rb(segs, ch=None):
    out = []
    for t, r in segs:
        if not r:
            out.append(KW.sub(lambda m: f'<span class="nw">{m.group(0)}</span>', esc(t)))
        else:
            h = esc(t).replace(esc(ch), f'<mark>{esc(ch)}</mark>') if ch else esc(t)
            cls = ' class="nb"' if len(t) <= 6 else ''
            out.append(f'<ruby{cls}>{h}<rt>{esc(r)}</rt></ruby>')
    return ''.join(out)

def kana(s):
    return re.sub(r'[.\-]', '', s or '')

def kun_reads(kun):
    """훈독 표기를 점·하이픈 없이 이어 붙일 때, 같은 읽기가 두 번 나오지 않게 순서대로 한 번만"""
    out, seen = [], set()
    for x in kun or []:
        y = kana(x)
        if y and y not in seen:
            seen.add(y)
            out.append(y)
    return out

def flow(text, last='b'):
    s = str(text or '')
    parts = re.split(r'\s+→\s*', s)
    if len(parts) == 1:
        return escKo(s)
    arr = '<span class="arr">\u00a0→</span>'
    tail_n = 2 if len(parts) >= 3 else 1
    head, tail = parts[:-tail_n], parts[-tail_n:]
    out = [f'<span class="st">{escKo(p)}{arr}</span>' for p in head]
    if len(tail) == 1:
        out.append(f'<{last} class="st">{escKo(tail[0])}</{last}>')
    else:
        out.append(f'<span class="st">{escKo(tail[0])}{arr} <{last}>{escKo(tail[1])}</{last}></span>')
    return ' '.join(out)

# 해설 문장을 쉼표 뒤(따옴표·괄호 밖)에서 구절(.cl)로 묶는다. app.js 의 clauseHTML 과 같은 규칙.
NBQ = re.compile("('[^']{1,12}'|‘[^’]{1,12}’|“[^”]{1,12}”)")
WKEND = re.compile('(?:며|지만|는데|은데|인데|므로|면서|으나|하여|해서|되어|보아|아서|어서|하고|되고|있고|없고|이고|데서|보고|삼고|쓰고|놓고|따라|통해|더해|합쳐|붙여|빌려|바꿔|본떠|그려|줄여|있어|없어|넣어|대해|처럼|뿐|때문에|위해|대신|보면|하면|되면|쓰면|이나|거나|삼아|맡아|담아|모아|받아|잡아|거쳐|걸쳐|쓰여|바뀌어|갈라|잘라|옮겨|굽혀|견주어|엮어|묶어|쌓아|덮어|세워|올려|구워|벌려|들고|보며|(?<!그리)(?<![다라])(?<=[가-힣]{2})고)$')
WKAUX = '있없오왔가갔주준줄버놓둔두낸내'
PTEND = re.compile('[\u3400-\u9fff)」』’”\'\u2060](?:는|은|이|가|을|를|와|과|로|으로|에|에서|도)$')
# 한글 낱말 뒤 조사 가운데 꾸미는 말과 헷갈리지 않는 것만(을·를·에서·으로·에게·와·과, 세 글자 이상의 …가, '…문자로·것으로' 같은 말)
PTEND2 = re.compile('(?:[가-힣]{1,}(?:을|를|에서|으로|에게|와|과)|[가-힣]{2,}가|[가-힣]{1,}에|[가-힣]{2,}로|(?:문자|글자|것|꼴|모습|모양|뜻|부분|소리부|의미부|생략형)로)$')
LONGPAREN = re.compile(r'[(](?:[^()]|[(][^()]*[)]){9,}[)]')
QMOD = re.compile("['’”](?:이라는|라는|이라고|라고|는|의)$")
PTTOP = re.compile('(?:에서는|해자에서|에는|로는|으로는|해자는|해자도|지금은|글자는|문자는|뜻은|모양은|부분은|자형은|소리는|것은|때는|쪽은|본래는|원래는|일본어는)$')
PTNOT = re.compile('(?:새로|따로|서로|바로|주로|대로|스스로|차례로|실로|홀로|절로|별로|도로|인가|는가|은가|ㄴ가|다가|까|하는가|결과|효과|사과|가을|마을|노을|겨를)$')
COMMAEND = set('며고서데만나로니어아여해면라자게지요다도은는와과에이써뿐때')
def comma_kind(seg):
    # 쉼표의 급: 이음 어미·조사 뒤 쉼표는 가장 좋은 자리(False), 이름씨를 늘어놓은 쉼표(등딱지와 발, 꼬리)는 이음 어미 급('wk'),
    # 한자·따옴표 말만 늘어놓은 쉼표(藩主(번주), 廃藩…)는 가장 나중에 쓰는 자리('wk w4')
    w = re.sub(r"[(][^()]*[)]|'[^']*'|‘[^’]*’|“[^”]*”|「[^」]*」", '', seg.split(' ')[-1].replace('\u00a0', ' ').split(' ')[-1])
    h = re.findall('[가-힣]', w)
    return 'wk w4' if not h else False if h[-1] in COMMAEND else 'wk'

def clause_html(text):
    s = str(text or '')
    if re.search(r'\s→', s):
        return flow(s)
    s = mod_glue(s)  # 꾸미는 말 뒤에서는 줄을 넘기지 않는다
    cl, buf, q, d, i, wk, pp = [], '', False, 0, 0, False, False  # cl: [구절, 앞 경계의 급]
    while i < len(s):
        c = s[i]; buf += c
        if c == "'": q = not q
        elif c in '‘“': q = True
        elif c in '’”': q = False
        elif c in '(（「『':
            # 문장 끝에 붙은 긴 괄호 풀이(…풀이합니다(다른 설도 있습니다))는 괄호 앞에서 넘길 수 있다(pp: 빈칸 없이 잇는 경계, 쉼표와 같은 급)
            if c == '(' and not d and not q and not pp and buf[-2:-1] == '다' and LONGPAREN.match(s, i): cl.append([buf[:-1], wk]); buf = c; wk = 'pp'; pp = True  # 이 괄호 안은 보통 글처럼 구절을 나눈다
            else: d += 1
        elif c in ')）」』':
            if c == ')' and pp and not d: pp = False
            else: d = max(0, d - 1)
        elif c == ',' and not q and not d and s[i + 1:i + 2] == ' ' and not (buf[-2:-1] in tuple("'’”」』") and s[i + 2:i + 3] in tuple("'‘“「『")):
            cl.append([buf, wk]); buf = ''; i += 1
            wk = comma_kind(cl[-1][0])
        elif c == ',' and q and not d and s[i + 1:i + 2] == ' ':
            cl.append([buf, wk]); buf = ''; wk = 'wk w4'; i += 1  # 묶지 못한 긴 따옴표 말 안의 쉼표: 가장 나중에 쓰는 자리
        elif c == ' ' and not q and not d and WKEND.search(buf[:-1]) and s[i + 1:i + 2] and s[i + 1] not in WKAUX:
            cl.append([buf[:-1], wk]); buf = ''; wk = 'wk'
        elif c == ' ' and not q and not d and s[i + 1:i + 2] and QMOD.search(buf[:-1]):
            cl.append([buf[:-1], wk]); buf = ''; wk = 'wk w5'  # '…'라는 / 뜻으로: 따옴표 말이 길 때만 쓰는 마지막 자리
        elif c == ' ' and not q and not d and s[i + 1:i + 2] and (PTEND.search(buf[:-1]) or PTTOP.search(buf[:-1]) or (PTEND2.search(buf[:-1]) and not PTNOT.search(buf[:-1]))):
            # 조사 뒤도 뜻이 끊기는 경계. 주제(…은/…는) 뒤는 w3, 그 밖의 조사 뒤는 w4: fitCl 은 쉼표 → 이음 어미 → 주제 → 그 밖의 조사 순서로 넘길 자리를 고른다
            last = buf[-2:-1]  # 주어(…이/…가)와 서술어 사이는 가장 나중에 쓰는 자리(w5)
            cl.append([buf[:-1], wk]); buf = ''; wk = 'wk w3' if last in '은는' or PTTOP.search(cl[-1][0]) else 'wk w5' if last in '이가' else 'wk w4'
        i += 1
    if buf: cl.append([buf, wk])
    tier = lambda k: 5 if 'w5' in str(k) else 4 if 'w4' in str(k) else 3 if 'w3' in str(k) else 2 if k and k != 'pp' else 1
    sep = lambda k: '' if k == 'pp' else ' '
    i = 0
    while i < len(cl) - 1:  # 너무 짧은 구절은 옆 구절과 합친다: 앞뒤 경계 가운데 약한 쪽을 없앤다('회의문자로 / 보고 / 풀이' → '회의문자로 보고 / 풀이')
        if len(cl[i][0]) >= 3: i += 1
        elif i and (tier(cl[i][1]) > tier(cl[i + 1][1]) or (tier(cl[i][1]) == tier(cl[i + 1][1]) and len(cl[i - 1][0]) < len(cl[i + 1][0]))): cl[i - 1:i + 1] = [[cl[i - 1][0] + sep(cl[i][1]) + cl[i][0], cl[i - 1][1]]]
        else: cl[i:i + 2] = [[cl[i][0] + sep(cl[i + 1][1]) + cl[i + 1][0], cl[i][1]]]
    if len(cl) > 1 and len(cl[-1][0]) < 3: cl[-2:] = [[cl[-2][0] + sep(cl[-1][1]) + cl[-1][0], cl[-2][1]]]
    nb = lambda t: ''.join(f'<span class="nb">{escKo(x)}</span>' if k % 2 else escKo(x) for k, x in enumerate(NBQ.split(t)))
    return nb(cl[0][0]) if len(cl) == 1 else ''.join(f'{sep(x[1]) if k else ""}<span class="cl{" " + x[1] if x[1] else ""}">{nb(x[0])}</span>' for k, x in enumerate(cl))

def jo(r, t):
    n = r[8][t-3] if r[8] else None
    return r[t][:n] if n is not None else r[t]

def gai(r, t):
    n = r[8][t-3] if r[8] else None
    return r[t][n:] if n is not None else []

def part_info(el):
    if el in P:
        return P[el]
    if el in BY:
        return (K[BY[el]][6][0], '')
    return (el, '')

def enc(ch):
    from urllib.parse import quote
    return quote(ch, safe='')

# ---------- 색인 ----------
PART_IDS = {}
for i, r in enumerate(K):
    for el in set(r[7]):
        PART_IDS.setdefault(el, []).append(i)

# 단어 색인: 이 글자가 들어간 단어 (다른 한자 페이지의 예문에서 모은 것)
WORD_IDS = {}
for i, r in enumerate(K):
    d = D[r[0]]
    for x in d.get('x') or []:
        wtext = ''.join(t for t, _ in x['w'])
        wread = ''.join(rd or t for t, rd in x['w'])
        for ch in wtext:
            if ch in BY:
                WORD_IDS.setdefault(ch, []).append((wtext, wread, x.get('ko', ''), x.get('t', 'on')))

from functools import lru_cache

def similar(ch, n=8):
    """부품을 2개 이상 함께 쓰는 글자"""
    i = BY[ch]
    mine = set(K[i][7])
    if len(mine) < 2:
        return []
    cand = {}
    for el in mine:
        for j in PART_IDS.get(el, []):
            if j != i:
                cand[j] = cand.get(j, 0) + 1
    order = sorted((j for j, c in cand.items() if c >= 2), key=lambda j: (-cand[j], K[j][1], j))
    return order[:n]

def same_sound(ch, n=10):
    i = BY[ch]
    out = []
    for reading in K[i][5]:
        for j, r in enumerate(K):
            if j != i and reading in r[5] and j not in out:
                out.append(j)
    out.sort(key=lambda j: (K[j][1], j))
    return out[:n], len(out)

# ---------- 페이지 조각 ----------
def head(title, desc, canonical, og_image=None, extra='', ads=True):
    # ads=False: 문의·약관처럼 읽을거리가 아닌 안내 페이지에는 광고 스크립트를 넣지 않는다 (애드센스 '게시자 콘텐츠가 없는 화면에 광고' 사유, 2026-12-24)
    ad = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5191355801401899" crossorigin="anonymous"></script>\n' if ads else ''
    og_img = f'\n<meta property="og:image" content="{og_image}">' if og_image else ''
    return f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="빛나는 일본어">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canonical}">
<meta property="og:locale" content="ko_KR">{og_img}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FBF9F5">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
{ad}<link rel="stylesheet" href="/style.css?v={V}">
{extra}</head>
<body class="static">
'''

def header():
    return '''<header>
  <a class="logo" href="/"><span class="spark" aria-hidden="true">✨</span><span><b>빛나는 일본어</b><small lang="ja">キラキラ日本語</small></span></a>
  <nav>
    <a href="/#/n5">N5</a><a href="/#/n4">N4</a><a href="/#/n3">N3</a><a href="/#/n2">N2</a><a href="/#/n1">N1</a><i class="sep"></i>
    <a href="/#/parts">그림 조각</a><a href="/#/test">테스트</a><a href="/#/random">랜덤</a><a href="/#/guide">가이드</a>
  </nav>
</header>
'''

FOOTER_NAV = '<p class="fnav"><a href="/about/">소개</a><a href="/contact/">문의</a><a href="/privacy/">개인정보처리방침</a><a href="/terms/">이용약관</a></p>'

def footer():
    return f'''<footer>
  <p class="flogo"><b>빛나는 일본어</b> · <span lang="ja">キラキラ日本語</span></p>
  {FOOTER_NAV}
  <p>COPYRIGHT © KIRAKIRANIHONGO ALL RIGHTS RESERVED</p>
</footer>
'''

SCRIPT = '''<script>
// 음성: 미리 만든 자연음성 mp3를 먼저 재생하고, 없으면 브라우저 일본어 음성으로 읽습니다.
(function(){
  function speak(t){ if(!window.speechSynthesis) return; var u=new SpeechSynthesisUtterance(t); u.lang='ja-JP'; u.rate=.9;
    var v=speechSynthesis.getVoices().filter(function(x){return /^ja([-_]|$)/i.test(x.lang)})[0]; if(v) u.voice=v;
    speechSynthesis.cancel(); speechSynthesis.speak(u); }
  document.addEventListener('click', function(e){
    var b=e.target.closest('[data-say]'); if(!b) return;
    var src=b.getAttribute('data-src'), said=false;
    if(src){ var a=new Audio(src); a.addEventListener('error',function(){ if(!said){said=true; speak(b.getAttribute('data-say'));} });
      a.play().catch(function(){ if(!said){said=true; speak(b.getAttribute('data-say'));} }); return; }
    speak(b.getAttribute('data-say'));
  });
})();
// 예문 스위치: 히라가나 가리기 · 한글 독음 (기본은 둘 다 켜짐, 끄면 localStorage 에 기억)
(function(){
  var boxes = document.querySelectorAll('#ex, .excols');
  var hf = document.getElementById('hidefuri'), hk = document.getElementById('hideko');
  if(!boxes.length) return;
  function apply(box){ for(var i=0;i<boxes.length;i++){ boxes[i].classList.toggle('hidefuri', box.f); boxes[i].classList.toggle('hideko', box.k); } }
  var st = { f: localStorage.getItem('hidefuri') === '1', k: localStorage.getItem('hideko') === '1' };
  if(hf){ hf.checked = st.f; hf.onchange = function(){ st.f = hf.checked; localStorage.setItem('hidefuri', st.f ? '1' : '0'); apply(st); }; }
  if(hk){ hk.checked = !st.k; hk.onchange = function(){ st.k = !hk.checked; localStorage.setItem('hideko', st.k ? '1' : '0'); apply(st); }; }
  apply(st);
})();
// 예문 줄 고르게: 마지막 줄에 "た。"처럼 몇 글자만 남지 않도록, 줄 수는 그대로 두고 오른쪽 여백을 늘려 줄 길이를 맞춘다.
// CSS text-wrap(balance·pretty)은 쓰지 않는다: 아이폰(사파리·네이버 앱 등 WebKit)은 후리가나가 든 문장에서 오히려 줄을 하나 더 만든다.
// 글꼴·글자 크기·화면 폭이 나중에 바뀌어도 다시 맞추도록 문장마다 크기를 지켜본다.
function balOne(p){
  p.style.paddingRight='';
  var base=parseFloat(getComputedStyle(p).paddingRight)||0, h=p.offsetHeight, room=p.clientWidth-base;
  if(room>0){ var lo=0, hi=Math.floor(room*0.6);
    while(hi-lo>2){ var mid=(lo+hi)>>1; p.style.paddingRight=(base+mid)+'px'; if(p.offsetHeight>h) hi=mid; else lo=mid; }
    p.style.paddingRight=lo?(base+lo)+'px':''; }
  p._bw=p.offsetWidth; p._bh=p.offsetHeight;
}
var balRO=window.ResizeObserver?new ResizeObserver(function(es){ for(var i=0;i<es.length;i++){ var p=es[i].target; if(p.offsetWidth!==p._bw||p.offsetHeight!==p._bh) balOne(p); } }):null;
function balJa(root){
  var ps=(root||document).querySelectorAll('.exs .ja, .excols .ja');
  for(var i=0;i<ps.length;i++){ balOne(ps[i]); if(balRO) balRO.observe(ps[i]); }
}
if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function(){ balJa(); });
addEventListener('load', function(){ balJa(); });
balJa(); if(document.fonts) document.fonts.ready.then(function(){ balJa(); });
var balT; addEventListener('resize', function(){ clearTimeout(balT); balT=setTimeout(balJa,150); });
// 해설 문장의 쉼표 줄바꿈: 구절(.cl) 너비를 실제로 재서, 모든 줄이 칸에 들어가고 앞줄이 칸의 40% 이상·마지막 줄이 25% 이상일 때만
// 쉼표 뒤에서 줄을 바꾼다(.fit/.nl). 조건이 안 맞으면 아무것도 하지 않아 원래대로 길이를 고르게 나눈 줄바꿈이 된다. PC 폭(821px 이상)만.
function fitCl(root){
  var ss=(root||document).querySelectorAll('.exp .sen');
  for(var i=0;i<ss.length;i++){ var sen=ss[i], cs=sen.querySelectorAll('.cl'), n=cs.length, j;
    if(n<2||n>18) continue;
    sen.classList.remove('fit'); for(j=0;j<n;j++) cs[j].classList.remove('nl');
    var W=sen.clientWidth-1; if(W<200) continue;
    // 문장을 한 줄로 펴 놓고(.meas) 구절마다 왼쪽·오른쪽 끝을 잰다: j~k 구절을 한 줄에 두면 너비는 R[k]-L[j]
    sen.classList.add('meas'); var L=[], R=[], nbig=0, q;
    for(j=0;j<n;j++){ q=cs[j].getBoundingClientRect(); L[j]=q.left; R[j]=q.right; if(R[j]-L[j]>W) nbig++; }
    sen.classList.remove('meas');
    var tot=R[n-1]-L[0]; if(tot<=W) continue;
    // 넘길 자리 고르기(2026-12-24): 쉼표 뒤 → 이음 어미 뒤(.wk) → 주제 …은/…는 뒤(.w3) → 그 밖의 조사 뒤(.w4) → 주어 …이/…가 뒤(.w5) 순서로 좋은 자리.
    // 칸에 들어가는 모든 나눔 가운데 점수(나쁜 자리·짧은 줄일수록 큼)가 가장 낮은 것을 고른다.
    // 약한 자리에서 넘기면서 쉼표를 줄 가운데 남겨 두면 감점: 쉼표가 있는 문장은 쉼표에서 먼저 넘긴다.
    // 한 줄보다 긴 구절은 혼자 줄을 차지하고(앞뒤에서 넘김) 그 안에서는 브라우저가 낱말 단위로 넘긴다.
    var best=null, nat=Math.ceil(tot/W), tier=[0], narrow=W<parseFloat(getComputedStyle(sen).fontSize)*26, MINW=narrow?[0,.15,.2,.4,.2,.2]:[0,.2,.3,.15,.3,.3], LAST=[0,.15,.2,.25,.25,.25], COST=[0,0,3,4,6,8];
    for(j=1;j<n;j++){ var cn=cs[j].classList; tier[j]=cn.contains('w5')?5:cn.contains('w4')?4:cn.contains('w3')?3:cn.contains('wk')?2:1; }
    // 기준에 맞는 나눔이 없으면(rx=1) 짧은 줄 기준과 줄 수 한도를 풀어서 다시 찾는다: 그래도 뜻 자리에서만 넘긴다.
    // 좁은 화면에서는 한 줄에 짧은 주제어(지금은, 설문해자는)만 남기지 않는다(2026-12-24 사용자): 다른 길이 전혀 없을 때(rx=2)만 허용
    for(var rx=0;rx<3&&!best;rx++) for(var m=1;m<(1<<(n-1));m++){
      // 한 줄보다 긴 구절은 브라우저가 안에서 넘긴다: 그 줄(fz)은 남은 너비를 어림만 하고 짧은 줄 기준을 보지 않는다
      var cur=R[0]-L[0], lines=1, ok=true, cost=0, weak=false, skip=0, lt=1, fz=false;
      if(cur>W){ lines+=Math.floor(cur/W); cur=cur%W+W*.1; fz=true; }
      for(j=1;j<n;j++){
        if(m>>(j-1)&1){ if(!fz){ if(cur<W*MINW[tier[j]]*(rx&&!(narrow&&tier[j]===3&&rx<2)?.4:1)){ ok=false; break; } cost+=(1-cur/W)*(1-cur/W)*3; }
          lines++; cur=R[j]-L[j]; fz=false; lt=tier[j]; cost+=COST[lt]; if(lt>1) weak=true; }
        else { cur+=R[j]-R[j-1]; if(tier[j]===1) skip++; if(cur>W&&(fz||R[j]-L[j]<=W)){ ok=false; break; } }
        if(cur>W){ lines+=Math.floor(cur/W); cur=cur%W+W*.1; fz=true; }
      }
      if(!ok) continue;
      if(!fz&&cur<W*LAST[lt]*(rx?.4:1)) continue;
      if(lines>nat+(narrow?2:1)+nbig+rx*2) continue;
      cost+=(lines>nat?(lines-nat)*2:0)+(weak?skip*(narrow?10:6):0);
      if(!best||cost<best.c) best={m:m,c:cost};
    }
    if(!best) continue;
    sen.classList.add('fit'); for(j=1;j<n;j++) if(best.m>>(j-1)&1) cs[j].classList.add('nl');
  }
}
if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function(){ fitCl(); });
addEventListener('load', function(){ fitCl(); });
var fitT; addEventListener('resize', function(){ clearTimeout(fitT); fitT=setTimeout(function(){ fitCl(); },150); });
fitCl(); if(document.fonts) document.fonts.ready.then(function(){ fitCl(); });
</script>
'''

# ---------- 글 페이지(소개·문의·약관·가이드·첫 화면 고정 글) 줄바꿈 (2026-12-24 사용자) ----------
# 한자 해설과 같은 기준: 한 문장씩 줄을 바꾸고(.exp .sen), 한 줄에 안 들어가는 긴 문장은 fitCl 이 쉼표·이음 어미 뒤 구절(.cl)에서 넘긴다.
# 글에 링크·굵은 글씨 태그가 섞여 있어, 태그 안과 괄호·따옴표 안에서는 나누지 않는다.
FIT_SCRIPT = '<script>\n' + SCRIPT[SCRIPT.index('function fitCl'):]
# 2026-12-24 사용자: "어색하게 길다 싶은 거는 쉼표 뒤로 끊어도 된다" → 글 페이지에서는 한 줄에 들어가더라도 칸의 70% 를 넘게 길면
# 쉼표 뒤(이음 어미·손 표시 경계는 제외)에서 두 줄로 나눈다. 두 줄 길이가 가장 비슷해지는 쉼표를 고르고, 어느 한 줄이 칸의 25% 미만이면 나누지 않는다.
FIT_SCRIPT = FIT_SCRIPT.replace('</script>', """function fitLong(){
  if(!(window.matchMedia&&matchMedia('(min-width:821px)').matches)) return;
  var ss=document.querySelectorAll('.doc .sen');
  for(var i=0;i<ss.length;i++){ var sen=ss[i]; if(sen.classList.contains('fit')) continue;
    var cs=sen.querySelectorAll('.cl'), n=cs.length, j; if(n<2) continue;
    for(j=0;j<n;j++) cs[j].classList.remove('nl'); sen.classList.remove('fit');
    var W=sen.clientWidth-1; sen.classList.add('meas'); var w=[], tot=0, sp=parseFloat(getComputedStyle(sen).fontSize)*.3;
    for(j=0;j<n;j++){ w[j]=cs[j].getBoundingClientRect().width; tot+=w[j]+(j?sp:0); }
    sen.classList.remove('meas');
    if(tot>W||tot<W*.7) continue;
    var best=-1, bd=1e9, a=0;
    for(j=1;j<n;j++){ a+=w[j-1]+(j>1?sp:0); if(cs[j].classList.contains('wk')||!/,$/.test(cs[j-1].textContent)) continue;
      var b=tot-a-sp; if(a<W*.25||b<W*.25) continue; if(Math.abs(a-b)<bd){ bd=Math.abs(a-b); best=j; } }
    if(best<0) continue;
    sen.classList.add('fit'); cs[best].classList.add('nl');
  }
}
function fitDoc(){ fitCl(); fitLong(); }
addEventListener('load', fitDoc); if(document.fonts) document.fonts.ready.then(fitDoc);
if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitDoc);
var fitT2; addEventListener('resize', function(){ clearTimeout(fitT2); fitT2=setTimeout(fitDoc,200); });
fitDoc();
</script>""")

# 꾸미는 말(…하는, …한, …의 등) 바로 뒤에서는 줄이 넘어가지 않게 다음 낱말과 끊지 않는 공백으로 붙인다(휴대폰 폭 포함).
# 한 줄이 짧은 휴대폰에서 덩어리가 너무 길어지지 않게 두 낱말 합이 14자 이하일 때만, 연달아 붙이지는 않는다.
MODEND = '(?:의|하는|되는|있는|없는|않는|같은|아는|보는|쓰는|쓰이는|나오는|남기는|놓은|않은|적은|다른|모든|어려운|쉬운|굽은|맞는|알맞은|나타내는|가리키는|보이는|이르는|부르는|드는|세다는|이루지)'
# 꾸미는 말·홑낱말 판별(2026-12-24): 줄 끝에 와도 되는 것은 조사·이음 어미로 끝난 말뿐이다. 그래서
#  (1) 위 목록으로 끝나는 말, (2) 마지막 글자 받침이 ㄴ·ㄹ 인 말(합쳐진·갈라진·만들·큰 …), (3) …는 으로 끝나는 말(깎는·쓴다는 …)
# 은 다음 낱말과 붙인다. 다만 주제·목적 조사나 이음 어미로 끝난 말(MODNOT)은 붙이지 않는다. app.js modGlue 와 같은 규칙.
MODNOT = re.compile('(?:을|를|일|만|뿐|란|면|런|에서는|에는|로는|에선|해자는|지금은|글자는|문자는|뜻은|모양은|부분은|자형은|소리는|것은|때는|쪽은|본래는|원래는|일본어는|한국어는|이는|그러나|하지만|또한|한편|본떴는지는|때문|부분|처음|다음|지금|오늘|사람|마을|가을|겨울|본래|원래|처럼|보다|마다|부터|까지|조차|대신|동안|때문에|그리고|여기서|거기서)$')
MOD1 = set('큰 두 세 네 그 이 저 한 새 옛 각 단 온 첫 여러 이런 그런 어떤 모든 다른'.split())
MODWORD = re.compile('([가-힣·]+|[\u3400-\u9fff]+) (?=([^ ]+))')
_MODE = re.compile(MODEND + '$')
# 줄 끝에 와도 되는 말의 마지막 글자(조사·이음 어미·부사 끝). 이 글자로 끝나지 않는 한글 낱말(시대·지붕·이름 같은 홑이름씨)은 다음 낱말과 한 덩어리다.
CHUNKEND = set('씩이가을를은는에의로와과도서고며면게지해어아여히리나든데니라다요께만뿐란써봐워져쳐켜려러록듯채때중뒤위앞곧또및즉등후더')
MODNOUN = re.compile('(?:소리|머리|자리|거리|다리|꼬리|무리|뿌리|가지|^에도)$')
MOD1NOT = set('곧 또 및 즉 등 때 뒤 위 앞 중 후 더 왜 꼭 다 뿐 채 듯 데'.split())
MODADV = set('따로 함께 다시 모두 서로 각각 아직 이미 매우 가장 주로 바로 새로 널리 흔히 특히 잘 더 덜 안 못 다'.split())
def _is_mod(w):
    if w in MODADV or w in MOD1: return True
    if len(w) == 1: return w not in MOD1NOT and '가' <= w <= '힣'
    if MODNOT.search(w): return False
    if _MODE.search(w) or w.endswith('는') or MODNOUN.search(w): return True
    if (ord(w[-1]) - 0xAC00) % 28 in (4, 8): return True
    return w[-1] not in CHUNKEND
def wlen(x):  # 화면 너비 어림: 한글·한자는 1, 그 밖(따옴표·괄호·쉼표·빈칸·숫자·로마자)은 0.5
    return sum(1 if ord(c) >= 0x1100 else .5 for c in x)
GLUECAP = 16  # 붙인 덩어리 너비 한도: 폭 320 휴대폰 한 줄에 들어가는 길이
QUOTED = re.compile("'[^']+'|‘[^’]+’|“[^”]+”|「[^」]+」")
def _quote_glue(t):
    # 짧은 따옴표 말('번호, 이름, 부르짖다')은 안에서 줄이 갈라지지 않게 한 덩어리로 만든다.
    # 다만 따옴표 말에 붙은 꾸미는 말('…'라는 뜻)까지 합쳐 한도를 넘으면 그대로 둔다: 꾸미는 말 뒤에서 끊기는 쪽이 더 어색하다
    def f(m):
        a, b = m.start(), m.end()
        if m.group(0)[0] == '「': return m.group(0).replace(' ', '\u00a0') if wlen(m.group(0)) <= GLUECAP else m.group(0)  # 「한자(뜻)」 덩어리는 갈라지지 않게
        pre = t[t.rfind(' ', 0, a) + 1:a]
        e = t.find(' ', b); e = len(t) if e < 0 else e
        suf = t[b:e]
        n = wlen(pre + m.group(0) + suf)  # 2026-12-24 사용자: 따옴표 말은 통째로 두고, 길면 '…'라는 뒤에서 넘긴다
        return m.group(0).replace(' ', '\u00a0') if n <= GLUECAP else m.group(0)
    return QUOTED.sub(f, t)
def mod_glue(t):
    t = _quote_glue(t)
    end = len(t.rstrip())
    # 문장 끝 서술어는 앞말과 먼저 묶는다(뜻으로 씁니다.): 그 앞말에 다른 말을 더 붙일 때는 두 낱말 길이를 함께 센다
    ws = t[:end].split(' ')
    pen = end - len(ws[-1]) - 1 - len(ws[-2]) if len(ws) > 1 and wlen(ws[-2]) + .5 + wlen(ws[-1]) <= GLUECAP and ws[-2][-1:] not in ',.' else -1
    out, last, unit = [], 0, 0
    for m in MODWORD.finditer(t):
        w, nx = m.group(1), m.group(2)
        ts = t.rfind(' ', 0, m.start()) + 1  # 이 낱말이 든 토막의 시작('새다'라는 → 따옴표부터)
        tok = t[ts:m.end() - 1]
        han = '\u3400' <= w[0] <= '\u9fff'  # 조사 없이 홀로 쓴 한자(去 부분, 鬽 항목)는 다음 낱말과 붙인다
        if han and tok != w: continue
        cur = (unit if out and last == ts else 0) + wlen(tok)
        label = nx[:1] == '「' and tok == w and not han and 1 < len(w) <= 4 and w[-1] not in CHUNKEND  # 의미부 「日」: 이름표와 낫표 말은 붙여 둔다
        full = nx
        k = nx.find('(')
        if k > 0 and ')' not in nx[k:]: nx = nx[:k]  # 긴 괄호 풀이(…입니다(설문해자: …))는 괄호 앞에서 넘어갈 수 있으므로 괄호 앞까지만 센다
        if '¦' in nx[:1] or tok[-1:] in ',.' or QMOD.search(tok): continue  # '…'라는 뒤는 넘길 수 있는 자리로 둔다(2026-12-24 사용자)
        mod = han or _is_mod(w) and not (len(w) == 1 and tok != w and w not in MODADV and w != '의')  # 語)는, 兆는: 조사 한 글자는 꾸미는 말이 아니다
        tail = m.end() + len(full) >= end or full[-1:] in '.!?'  # 문장의 마지막 낱말(서술어)은 혼자 다음 줄로 떨어지지 않게 앞말과 붙인다
        aux = nx[:1] in '있없않'  # …수 있다, …지 않다
        need = wlen(nx) + (.5 + wlen(ws[-1]) if m.end() == pen else 0)
        if m.end() == pen and (mod or label) and cur + .5 + need > GLUECAP >= cur + .5 + wlen(nx): pen = -1; need = wlen(nx)  # 꾸미는 말이 먼저: '…'라는 뜻이 / 나왔습니다
        if not (label or (tail and pen >= 0 and ts >= pen) or ((mod or tail or aux) and cur + .5 + need <= GLUECAP)): continue
        out.append(t[last:m.end() - 1] + '\u00a0'); last = m.end(); unit = cur + .5
    return ''.join(out) + t[last:]

def _sen_html(inner):
    tags = []
    def hide(m):
        tags.append(m.group(0)); return chr(0xE000 + len(tags) - 1)
    t = re.sub(r'<[^>]+>', hide, re.sub(r'\s*\n\s*', ' ', inner.strip()))
    t = mod_glue(t)
    t = re.sub('([)）」』”’])(?=[가-힣])', '\\1\u2060', t)  # 닫는 괄호·따옴표 뒤 조사(…語)는, 「虎」를)가 혼자 다음 줄로 떨어지지 않게 낱말 이음표를 넣는다
    sens, cl, buf, q, d, td, wk, i = [], [], '', False, 0, 0, False, 0
    def end_clause():
        nonlocal buf, cl
        if buf.strip(): cl.append([buf.strip(), wk])
        buf = ''
    def end_sentence():
        nonlocal cl
        end_clause()
        j = 0
        while j < len(cl) - 1:  # 너무 짧은 구절은 옆 구절과 합친다
            if len(cl[j][0]) < 10 and cl[j + 1][1] != 'm': cl[j:j + 2] = [[cl[j][0] + ' ' + cl[j + 1][0], cl[j][1]]]
            elif len(cl[j][0]) < 10 and j and cl[j][1] != 'm': cl[j - 1:j + 1] = [[cl[j - 1][0] + ' ' + cl[j][0], cl[j - 1][1]]]
            else: j += 1
        if len(cl) > 1 and len(cl[-1][0]) < 8 and cl[-1][1] != 'm': cl[-2:] = [[cl[-2][0] + ' ' + cl[-1][0], cl[-2][1]]]
        if cl:
            sens.append(cl[0][0] if len(cl) == 1 else ' '.join(f'<span class="cl{" wk" if x[1] else ""}">{x[0]}</span>' for x in cl))
        cl = []
    while i < len(t):
        c = t[i]; buf += c; nx = t[i + 1:i + 2]
        if 0xE000 <= ord(c) < 0xF000:
            tg = tags[ord(c) - 0xE000]
            if tg.startswith('</'): td = max(0, td - 1)
            elif not tg.endswith('/>') and not tg.lower().startswith('<br'): td += 1
        elif c == '¦':  # 글쓴이가 손으로 넣은 '여기서 넘겨도 됨' 표시: 쉼표가 없는 긴 문장의 뜻 덩어리 경계. 짧은 구절 합치기로 지워지지 않는다
            buf = buf[:-1]; end_clause(); wk = 'm'
        elif c == "'": q = not q
        elif c in '‘“': q = True
        elif c in '’”': q = False
        elif c in '(（「『': d += 1
        elif c in ')）」』': d = max(0, d - 1)
        elif c in '.!?' and nx == ' ' and not q and not d and not td and not buf[-2:-1].isdigit() and not buf[-2:-1].isascii():
            wk_keep = wk; end_sentence(); wk = False; i += 1
        elif c == ',' and nx == ' ' and not q and not d and not td:
            end_clause(); wk = False; i += 1
        elif c == ' ' and not q and not d and not td and WKEND.search(buf[:-1]) and nx and nx not in WKAUX:
            buf = buf[:-1]; end_clause(); wk = True
        i += 1
    end_sentence()
    out = ' '.join(f'<span class="sen">{x}</span>' for x in sens)
    return re.sub('[\ue000-\uefff]', lambda m: tags[ord(m.group(0)) - 0xE000], out)

def doc_wrap(body):
    def rep(m):
        tag, attrs, inner = m.group(1), m.group(2), m.group(3)
        if re.search(r'class="(crumb|updated)"', attrs): return m.group(0)
        if 'class="' in attrs: attrs = attrs.replace('class="', 'class="exp dexp ', 1)
        else: attrs = ' class="exp dexp"' + attrs
        return f'<{tag}{attrs}>{_sen_html(inner)}</{tag}>'
    return re.sub(r'<(p|li)((?:\s[^>]*)?)>(.*?)</\1>', rep, body, flags=re.S)


def svg_color(ch, parts):
    color = {}
    for n, (el, _) in enumerate(parts):
        key = el or '#'+str(n)
        if key not in color:
            color[key] = len(color) % 6
    out = ['<svg class="kv" viewBox="0 0 109 109" role="img" aria-label="%s의 그림 조각별 색 구분"><path class="guide" d="M54.5,0V109M0,54.5H109"/>' % esc(ch)]
    order = []
    for n, (el, paths) in enumerate(parts):
        c = color[el or '#'+str(n)]
        out.append(f'<g class="p{c}">' + ''.join(f'<path d="{d}"/>' for d in paths) + '</g>')
    out.append('</svg>')
    return ''.join(out)

def svg_strokes(ch, parts, total):
    paths = [d for _, ps in parts for d in ps]
    out = ['<svg class="kv draw" viewBox="0 0 109 109" role="img" aria-label="%s의 획순, 총 %d획"><path class="guide" d="M54.5,0V109M0,54.5H109"/>' % (esc(ch), total)]
    for n, d in enumerate(paths):
        nums = re.findall(r'-?[\d.]+', d)
        x, y = (nums + ['0', '0'])[:2]
        out.append(f'<path d="{d}" pathLength="1" style="animation-delay:{n*0.5}s"/>')
        out.append(f'<text class="num" x="{float(x)-6:g}" y="{float(y)+2:g}">{n+1}</text>')
    out.append('</svg>')
    return ''.join(out)

def rb_end(segs, ch, btn):
    """예문 끝에 문장 듣기 버튼을 붙인다 (app.js rbEnd 와 같은 규칙: 마지막 두 글자나 마지막 루비와 버튼을 한 덩어리로)."""
    if not segs:
        return btn
    *pre, last = segs
    t, r = last
    if r:
        return f'{rb(pre, ch)}<span class="jend">{rb([last], ch)}{btn}</span>'
    k = max(0, len(t) - 2)
    return f'{rb(pre + ([[t[:k], ""]] if k else []), ch)}<span class="jend">{esc(t[k:])}{btn}</span>'


def spk_button(text, key, label):
    p = audio_path(key) if key is not None else None
    attr = f' data-src="/{p}"' if p else ''
    return f'<button class="spk" type="button" data-say="{esc(text)}"{attr} aria-label="{esc(label)} 듣기">🔊</button>'


# ---------- 예문 한글 독음 (가나 읽기 → 한글 발음) ----------
# app.js 의 koYomi() 와 같은 규칙이다. 예문 토큰 [[표기, 읽기], ...] 을 받아
# 낱말 사이는 띄우고 조사·어미·문장부호는 앞 낱말에 붙인 한글 독음을 만든다.
import re
_CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
_JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'

_CHO_OF = {'ㄱ': 1, 'ㄲ': 1, 'ㅋ': 1, 'ㅂ': 17, 'ㅃ': 17, 'ㅍ': 17}
_NOLONG = ('みずうみ', 'つつうら')   # す·つ·ず 뒤의 う 가 긴소리가 아닌 낱말 (湖·津々浦々)
_LONGV = ('ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ')   # す·つ·ず 는 ㅡ: 数学 스가쿠, 交通 코츠


def _syl(cho, jung, jong=0):
    return chr(0xAC00 + (_CHO.index(cho) * 21 + _JUNG.index(jung)) * 28 + jong)


def _parts(s):
    t = ord(s) - 0xAC00
    return t // 588, (t % 588) // 28, t % 28


def _set_jong(s, jong):
    cho, jung, j = _parts(s)
    return s if j else _syl(_CHO[cho], _JUNG[jung], jong)


def _vowel(s):
    return _JUNG[_parts(s)[1]]


def _is_hangul(c):
    return '\uac00' <= c <= '\ud7a3'


def _is_kanji(c):
    return '\u4e00' <= c <= '\u9fff' or '\u3400' <= c <= '\u4dbf' or '\uf900' <= c <= '\ufaff'


def _is_kata(c):
    return '\u30a1' <= c <= '\u30ff'


_KANA = {}
for h, k in [('あ', '아'), ('い', '이'), ('う', '우'), ('え', '에'), ('お', '오'),
             ('か', '카'), ('き', '키'), ('く', '쿠'), ('け', '케'), ('こ', '코'),
             ('が', '가'), ('ぎ', '기'), ('ぐ', '구'), ('げ', '게'), ('ご', '고'),
             ('さ', '사'), ('し', '시'), ('す', '스'), ('せ', '세'), ('そ', '소'),
             ('ざ', '자'), ('じ', '지'), ('ず', '즈'), ('ぜ', '제'), ('ぞ', '조'),
             ('た', '타'), ('ち', '치'), ('つ', '츠'), ('て', '테'), ('と', '토'),
             ('だ', '다'), ('ぢ', '지'), ('づ', '즈'), ('で', '데'), ('ど', '도'),
             ('な', '나'), ('に', '니'), ('ぬ', '누'), ('ね', '네'), ('の', '노'),
             ('は', '하'), ('ひ', '히'), ('ふ', '후'), ('へ', '헤'), ('ほ', '호'),
             ('ば', '바'), ('び', '비'), ('ぶ', '부'), ('べ', '베'), ('ぼ', '보'),
             ('ぱ', '파'), ('ぴ', '피'), ('ぷ', '푸'), ('ぺ', '페'), ('ぽ', '포'),
             ('ま', '마'), ('み', '미'), ('む', '무'), ('め', '메'), ('も', '모'),
             ('や', '야'), ('ゆ', '유'), ('よ', '요'),
             ('ら', '라'), ('り', '리'), ('る', '루'), ('れ', '레'), ('ろ', '로'),
             ('わ', '와'), ('ゐ', '이'), ('ゑ', '에'), ('を', '오'), ('ゔ', '부'), ('ゎ', '와'),
             ('ぁ', '아'), ('ぃ', '이'), ('ぅ', '우'), ('ぇ', '에'), ('ぉ', '오')]:
    _KANA[h] = k

_KANA.update({'きゃ': '캬', 'きゅ': '큐', 'きょ': '쿄', 'ぎゃ': '갸', 'ぎゅ': '규', 'ぎょ': '교',
              'しゃ': '샤', 'しゅ': '슈', 'しょ': '쇼', 'じゃ': '자', 'じゅ': '주', 'じょ': '조',
              'ちゃ': '차', 'ちゅ': '츄', 'ちょ': '초', 'ぢゃ': '자', 'ぢゅ': '주', 'ぢょ': '조',
              'にゃ': '냐', 'にゅ': '뉴', 'にょ': '뇨', 'ひゃ': '햐', 'ひゅ': '휴', 'ひょ': '효',
              'びゃ': '뱌', 'びゅ': '뷰', 'びょ': '뵤', 'ぴゃ': '퍄', 'ぴゅ': '퓨', 'ぴょ': '표',
              'みゃ': '먀', 'みゅ': '뮤', 'みょ': '묘', 'りゃ': '랴', 'りゅ': '류', 'りょ': '료',
              'うぃ': '위', 'うぇ': '웨', 'うぉ': '워', 'いぇ': '예',
              'ふぁ': '화', 'ふぃ': '휘', 'ふぇ': '훼', 'ふぉ': '훠', 'ふゅ': '휴',
              'てぃ': '티', 'てゅ': '튜', 'でぃ': '디', 'でゅ': '듀', 'とぅ': '투', 'どぅ': '두',
              'つぁ': '차', 'つぃ': '치', 'つぇ': '체', 'つぉ': '초', 'ぐぁ': '과', 'くぁ': '콰'})
for _h in list(_KANA):
    if all('\u3041' <= c <= '\u3096' for c in _h):
        _KANA.setdefault(''.join(chr(ord(c) + 0x60) for c in _h), _KANA[_h])
_KANA.update({'ヵ': '카', 'ヶ': '카', 'ヮ': '와', 'ヰ': '이', 'ヱ': '에', 'ヲ': '오', 'ヴ': '부'})

_PUNCT = {'。': '.', '、': ', ', '．': '.', '，': ', ', '！': '!', '？': '?', '・': '·',
          '「': '「', '」': '」', '（': '(', '）': ')', '　': ' ', '…': '…', '：': ':', '；': ';',
          '～': '~', '〜': '~', '”': '”', '‘': '‘', '’': '’', '“': '“', ' ': ' ',
          '％': '%', '＃': '#'}
_FIXED = {'こんにちは': '콘니치와', 'こんばんは': '콘반와', 'こんにちわ': '콘니치와'}
_PUNCT_ONLY = '。、！？，．…」）'
_PARTICLES = set('はがをにでとのもへやかねよなぞぜさわ')
_LEAD_SPLIT = 'はへをがにのも'   # 앞 낱말 뒤에 붙어 뭉친 조사 후보
_CASE_AFTER = 'のにとが'         # 이 글자 뒤의 は/へ 는 조사


def _units(kana):
    out = []
    i, n = 0, len(kana)
    while i < n:
        two = kana[i:i + 2]
        if len(two) == 2 and two in _KANA:
            out.append(('S', _KANA[two], i))
            i += 2
            continue
        c = kana[i]
        if c in ('っ', 'ッ'):
            out.append(('G', None, i))
        elif c in ('ん', 'ン'):
            out.append(('N', None, i))
        elif c in ('ー', 'ｰ', '―'):
            out.append(('L', None, i))
        elif c in _KANA:
            out.append(('S', _KANA[c], i))
        elif c in _PUNCT:
            out.append(('P', _PUNCT[c], i))
        else:
            out.append(('X', c, i))
        i += 1
    return out


def _clean(s):
    s = re.sub(r'[ \t]+', ' ', s)
    s = re.sub(r' +([,.;:!?)\]])', r'\1', s)
    s = re.sub(r'([(\[]) +', r'\1', s)
    s = re.sub(r'([,.]){2,}', r'\1', s)
    return s.strip()


def kana_to_hangul(kana, surface='', lead=''):
    keep_u = bool(surface) and surface != kana and any(_is_kanji(c) for c in surface) \
        and surface[-1] in ('う', 'ウ') and kana[-1:] in ('う', 'ウ')
    units = _units(kana)
    keep_at = {m.start() + w.index('う', 1) for w in _NOLONG for m in re.finditer(w, kana)}
    kept, cut = [], -1   # cut: 바로 앞에서 뺀 う 의 위치. ごうう(豪雨)·ゆううつ(憂鬱)의 둘째 う 는 남긴다
    for u in units:
        if u[0] == 'S' and u[2] > 0 and kana[u[2]] in ('う', 'ウ') and kept and kept[-1][0] == 'S' and cut != u[2] - 1 and u[2] not in keep_at:
            if _vowel(kept[-1][1]) in _LONGV and not (keep_u and u[2] == len(kana) - 1):
                cut = u[2]
                continue
        kept.append(u)
    out, warn = list(lead), []
    for idx, u in enumerate(kept):
        if u[0] == 'S':
            out.append(u[1])
        elif u[0] == 'L':
            continue
        elif u[0] == 'G':
            nxt = next((x for x in kept[idx + 1:] if x[0] in ('S', 'P', 'X')), None)
            jong = 19
            if nxt and nxt[0] == 'S':
                jong = _CHO_OF.get(_CHO[_parts(nxt[1])[0]], 19)
            if out and _is_hangul(out[-1]):
                out[-1] = _set_jong(out[-1], jong)
        elif u[0] == 'N':
            nxt = next((x for x in kept[idx + 1:] if x[0] in ('S', 'P', 'X')), None)
            jong = 4
            if nxt and nxt[0] == 'S' and _CHO[_parts(nxt[1])[0]] in ('ㅁ', 'ㅂ', 'ㅃ', 'ㅍ'):
                jong = 16
            if out and _is_hangul(out[-1]):
                out[-1] = _set_jong(out[-1], jong)
            else:
                warn.append(kana)
        elif u[0] == 'P':
            out.append(u[1])
        else:
            warn.append(u[1])
            out.append(u[1])
    return _clean(''.join(out)), warn


def _split_kana(t, allow_lead):
    """가나 덩어리 → [(조각, 조사여부)] 조사 조각은 앞 낱말에 붙여 쓴다."""
    n = len(t)
    if n == 1 and t in _LEAD_SPLIT:
        return [(t, True)]
    out = []
    i = 0
    if allow_lead and n > 1 and t[0] in _LEAD_SPLIT and t[1] not in 'っんーゃゅょ':
        out.append((t[0], True))
        i = 1
    body_end = n
    while body_end > i and t[body_end - 1] in '。、！？，．…」）':
        body_end -= 1
    cur = ''
    last_particle = out[-1][0] if out else ''
    while i < n:
        c = t[i]
        if c in 'はへ' and cur and (i == body_end - 1 or _is_kata(cur[-1]) or cur[-1] in _CASE_AFTER):
            out.append((cur, False))
            out.append((c, True))
            cur = ''
            last_particle = c
            i += 1
            continue
        if not cur and c in 'はへ' and last_particle and last_particle in 'にのとが':
            out.append((c, True))
            last_particle = c
            i += 1
            continue
        cur += c
        i += 1
    if cur:
        out.append((cur, False))
    return out


def _attach(prev, tok):
    if not prev:
        return False
    if all(c in _PUNCT_ONLY for c in tok):
        return True
    if _is_kanji(prev[-1]):
        return True
    return tok[0] in _PARTICLES and len(tok) <= 4


# 연탁·반탁음화 안내 (app.js examples() 의 rend 와 같은 규칙): 배우는 한자의 후리가나에 기본 읽기는 없고
# 첫소리만 탁음(゛)·반탁음(゜)으로 바뀐 읽기가 있으면 한 줄을 붙인다 (星 ほし → 一番星 ぼし)
def rend_notes(x, ch, r):
    hira = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)
    base = [hira(b) for b in r[3]] + [k.split('.')[0].replace('-', '') for k in r[4]
                                       if not k.startswith('-') or len(unicodedata.normalize('NFD', k)) == len(k)]
    base = [b for b in base if b]
    hit = []
    for t, rd in list(x.get('w') or []) + list(x.get('ja') or []):
        i = t.find(ch)
        if not rd or i < 0 or (i == 0 and len(t) > 1) or any(b in rd for b in base):
            continue  # 여러 글자 덩어리의 첫 글자는 연탁되지 않는다
        for b in base:
            for m in ('\u3099', '\u309a'):
                v = unicodedata.normalize('NFC', b[0] + m) + b[1:]
                if len(v) == len(b) and (rd == v if len(t) == 1 else rd.endswith(v) if i == len(t) - 1 else v in rd[1:-1]):
                    hit.append((b, v, m))
    hit = [h for h in hit if not any(len(w) > len(h[1]) and h[1] in w for _, w, _ in hit)]  # 入口: く→ぐ 보다 くち→ぐち
    out = {}
    for b, v, m in hit:
        out.setdefault(v, (b, v, m))
    return ''.join(f'<p class="rend">※ {esc(ch)}({b}) → {v}: ' + ('앞말에 붙어 소리가 탁해지는 연탁입니다.' if m == '\u3099' else '앞소리에 붙어 ぱ행으로 바뀌는 반탁음화입니다.') + '</p>'
                   for b, v, m in out.values())

assert rend_notes({'w': [['星', 'ほし']], 'ja': [['一番', 'いちばん'], ['星', 'ぼし']]}, '星', [0, 0, 0, ['セイ'], ['ほし', '-ぼし']]).count('rend') == 1

def ko_yomi(segs):
    words, prev, force_new = [], None, False
    for t, r in segs:
        if r != '':
            words.append(kana_to_hangul(r, t)[0])
            prev, force_new = t, False
            continue
        for piece, is_particle in _split_kana(t, prev is not None and (_is_kanji(prev[-1]) or _is_kata(prev[-1]))):
            if is_particle:
                txt = '와' if piece[0] == 'は' else ('에' if piece[0] == 'へ' else kana_to_hangul(piece)[0])
                if words:
                    words[-1] += txt
                else:
                    words.append(txt)
            elif words and (((not force_new) and _attach(prev, piece)) or (len(piece) == 1 and piece in _LEAD_SPLIT)):
                words[-1] = kana_to_hangul(piece, piece, words[-1])[0]
            else:
                words.append(kana_to_hangul(piece, piece)[0])
            prev, force_new = piece, is_particle
    return _clean(' '.join(w for w in words if w))


def kanji_page(ch):
    i = BY[ch]
    r = K[i]
    d = D[ch]
    e = d.get('e') or {}
    lv, strokes, eum = r[1], r[2], r[5]
    means = r[6]
    on, kun = jo(r, 3), jo(r, 4)
    on_g, kun_g = gai(r, 3), gai(r, 4)
    url = f'{SITE}/k/{enc(ch)}/'
    pic = PIC.get(ch, '') or e.get('pic_ko', '')  # SPA(app.js)와 같은 data/pics.js 문장을 먼저 쓰고, 없을 때만 data/k의 pic_ko로 대체
    exp = e.get('exp', '')
    chain = e.get('chain', '')
    note = e.get('note', '')
    typ = e.get('type', '')

    mean0 = means[0] if means else ''
    title = (f'{ch} 일본 한자' + (f' · {mean0}' if mean0 else '')
             + (f' (음 {eum[0]})' if eum else '') + f' · JLPT N{lv} 읽기·예문 | 빛나는 일본어')
    # 설명: 150자 안팎
    read_txt = ' '.join([('음독 ' + '・'.join(on)) if on else '', ('훈독 ' + '・'.join(kun_reads(kun))) if kun else '']).strip()
    eum_txt = ('한국 한자음 ' + '·'.join(eum)) if eum else '한국 한자음 미정'
    desc = f'일본 한자 {ch}({mean0}, {eum_txt})는 JLPT N{lv} 상용한자 {i+1}번, 총 {strokes}획입니다. {exp}'
    if len(desc) > 155:
        desc = desc[:152].rsplit(' ', 1)[0] + '…'
    desc += ' ' + read_txt + ' 연상 그림과 예문으로 익혀 보세요.'
    if len(desc) > 175:
        desc = desc[:172].rsplit(' ', 1)[0] + '…'

    # 대표 발음
    rep_key = '、'.join([x for x in [on[0] if on else '', kana(kun[0]) if kun else ''] if x])
    rep_say = kana(rep_key)
    rep_btn = f'<button class="btn" type="button" data-say="{esc(rep_say)}"' + (f' data-src="/{audio_path(rep_key)}"' if audio_path(rep_key) else '') + '>🔊 대표 발음 듣기</button>'

    prev_i, next_i = (i-1 if i > 0 else None), (i+1 if i < len(K)-1 else None)
    pn = ''
    if prev_i is not None:
        pn += f'<a href="/k/{enc(K[prev_i][0])}/">‹ {prev_i} <span lang="ja">{esc(K[prev_i][0])}</span></a>'
    if next_i is not None:
        pn += f'<a href="/k/{enc(K[next_i][0])}/">{next_i+2} <span lang="ja">{esc(K[next_i][0])}</span> ›</a>'

    # 그림 세 칸
    parts_svg = svg_color(ch, d.get('p') or [])
    strokes_svg = svg_strokes(ch, d.get('p') or [], strokes)
    pic_img = f'<img class="kv" src="/img/{ord(ch):x}.webp{("?v=" + IMG_V[ch]) if ch in IMG_V else ""}" alt="{esc(pic)}" width="260" height="260" loading="eager" decoding="async">'

    # 기본 정보
    info = ['<section class="card kinfo"><div class="ch2"><h2>기본 정보</h2></div><dl class="read">']
    info.append(f'<dt>한국 한자음</dt><dd class="eum">{esc("·".join(eum) or "—")}</dd>')
    info.append('<dt>음독 <small lang="ja">(音読み)</small></dt><dd lang="ja">' +
                (''.join(f'<span class="kana on">{esc(x)}</span>' for x in on) or '—') + '</dd>')
    info.append('<dt>훈독 <small lang="ja">(訓読み)</small></dt><dd lang="ja">' +
                (''.join(f'<span class="kana kun">{esc(x)}</span>' for x in kun) or '—') + '</dd>')
    if on_g or kun_g:
        info.append('<dt>표 외 읽기 <small>(상용한자표 밖)</small></dt><dd lang="ja">' +
                    ''.join(f'<span class="kana on gai">{esc(x)}</span>' for x in on_g) +
                    ''.join(f'<span class="kana kun gai">{esc(x)}</span>' for x in kun_g) + '</dd>')
    info.append(f'<dt>핵심 뜻</dt><dd>“{esc(means[0])}”' + (' · ' + esc(', '.join(means[1:])) if len(means) > 1 else '') + '</dd>')
    info.append(f'<dt>급수·획수</dt><dd>JLPT N{lv} · 상용한자 {i+1}/2136번 · 총 {strokes}획</dd>')
    info.append('</dl></section>')

    # 모양 해설
    ety = ['<section class="card kety"><div class="ch2"><h2>한자 모양 해설</h2>' +
           (f'<span class="type">{esc(typ)}문자</span>' if typ else '') + '</div><div class="etybody">']
    if e.get('parts'):
        ety.append('<ul class="roles">')
        for p in e['parts']:
            nm = f' {esc(p["name"])}' if p.get('name') and p['name'] != p['c'] else ''
            ety.append(f'<li><b lang="ja">{esc(p["c"])}</b> <span class="role">{esc(p.get("role",""))}</span>{nm}</li>')
        ety.append('</ul>')
    ety.append('<div class="etytxt">')
    ety.append('<p class="exp">' + ' '.join(f'<span class="sen">{clause_html(s)}</span>' for s in re.split(r'(?<=[.!?])\s+', str(exp).strip())) + '</p>')  # 한 문장씩 줄을 바꾼다
    if chain:
        ety.append(f'<p class="chain">{flow(chain)}</p>')
    if note:
        ety.append('<p class="note exp">' + ' '.join(f'<span class="sen">{clause_html(x)}</span>' for x in re.split(r'(?<=[.!?])\s+', str(note).strip())) + '</p>')  # 주석도 해설과 같은 줄바꿈 기준
    ety.append('</div></div></section>')

    # 부품 조합 (formula)
    formula = ''
    chips = []
    seen = set()
    for p in (e.get('parts') or []):
        el = p['c']
        if el == ch or el in seen:
            continue
        seen.add(el)
        nm, em = part_info(el)
        href = f'/k/{enc(el)}/' if el in BY else f'/#/part/{enc(el)}'
        lbl = f' {esc(nm)}' if nm != el else ''
        chips.append(f'<a class="chip" href="{href}"><span class="e">{em}</span><span><b lang="ja">{esc(el)}</b>{lbl}</span></a>')
    if chips:
        formula = f'<p class="formula"><b lang="ja">{esc(ch)}</b> = ' + ' + '.join(chips) + '</p>'
    elif not e.get('parts'):
        formula = f'<p class="formula"><span><b lang="ja">{esc(ch)}</b>은(는) 더 나눌 수 없는 기본 글자입니다. 다른 한자의 그림 조각으로 쓰입니다.</span></p>'

    # 학습 포인트
    learn = ['<section class="card learn"><div class="ch2"><h2>학습 포인트</h2><small>읽기 · 부품 · 함께 보면 좋은 글자</small></div>']
    # 읽기
    if on and kun:
        on_note, kun_note, rg = f'음독 {len(on)}개', f'훈독 {len(kun)}개', '와'
    elif on:
        on_note, kun_note, rg = f'음독 {len(on)}개', '', '만'
    elif kun:
        on_note, kun_note, rg = '', f'훈독 {len(kun)}개', '만'
    else:
        on_note, kun_note, rg = '', '', ''
    gai_note = f' 상용한자표 밖 읽기 {len(on_g)+len(kun_g)}개도 함께 익혀 두면 실제 문장 읽기에 도움이 됩니다.' if (on_g or kun_g) else ''
    if on and kun:
        rtxt = f'음독 {len(on)}개와 훈독 {len(kun)}개가 실려 있습니다.'
    elif on:
        rtxt = f'음독 {len(on)}개만 실려 있고 훈독은 없습니다.'
    elif kun:
        rtxt = f'훈독 {len(kun)}개만 실려 있고 음독은 없습니다.'
    else:
        rtxt = '상용한자표에 실린 읽기가 없습니다.'
    use = ('음독은 한자어에서, 훈독은 그 말이 쓰이는 일본어 문장에서 주로 만납니다.' if (on and kun)
           else '음독은 주로 한자어에서 만납니다.' if on
           else '훈독은 그 말이 쓰이는 일본어 문장에서 주로 만납니다.' if kun else '')
    learn.append(f'<h3>읽기 정리</h3><p>{esc(ch)}는 일본 상용한자표 기준으로 {rtxt} {use}{gai_note}</p>')
    # 부품
    if e.get('parts'):
        rows = []
        for p in e['parts']:
            el = p['c']
            nm, em = part_info(el)
            cnt = len(PART_IDS.get(el, []))
            role = p.get('role', '')
            label = f'{em} {nm}'.strip() if nm != el else (em or '—')
            link = f'<a href="/k/{enc(el)}/">{esc(el)}</a>' if el in BY else esc(el)
            rows.append(f'<tr><td lang="ja" class="pc">{link}</td><td>{esc(label)}</td><td>{esc(role)}</td><td>{(str(cnt) + '자') if cnt else '—'}</td></tr>')
        learn.append('<h3>부품으로 보는 구조</h3><table class="ktab"><thead><tr><th>부품</th><th>뜻</th><th>역할</th><th>이 부품이 든 한자</th></tr></thead><tbody>'
                     + ''.join(rows) + '</tbody></table>'
                     + f'<p>부품의 뜻을 하나씩 붙여 보면 <b>{esc(ch)}</b>의 모양이 왜 이런 뜻이 되었는지 따라갈 수 있습니다.</p>')
    else:
        used = len(PART_IDS.get(ch, []))
        learn.append(f'<h3>부품으로 보는 구조</h3><p>{esc(ch)}는 더 쪼갤 수 없는 기본 글자입니다. '
                     f'이 글자 자체가 다른 한자의 부품으로 들어가는데, 무려 {used}자의 한자에 쓰입니다. '
                     f'기본 글자를 확실히 익혀 두면 그 글자가 들어간 한자를 훨씬 빨리 알아봅니다.</p>')
    # 연상
    if pic:
        learn.append(f'<h3>그림으로 기억하기</h3><p>{flow("연상: " + pic)}</p>')
    # 비슷한 글자
    sim = similar(ch)
    if sim:
        learn.append('<h3>부품이 겹치는 글자</h3><p>아래 글자는 ' + esc(ch) + '와(과) 부품을 두 개 이상 함께 씁니다. 나란히 놓고 다른 부분만 구별해 보세요.</p><div class="grid rel">'
                     + ''.join(f'<a href="/k/{enc(K[j][0])}/"><span class="ch" lang="ja">{esc(K[j][0])}</span><small>{esc(K[j][6][0])}</small></a>' for j in sim)
                     + '</div>')
    # 같은 한국 한자음
    snd, snd_n = same_sound(ch)
    if snd and snd_n <= 12:
        learn.append(f'<h3>같은 한국 한자음({esc("·".join(eum))})으로 읽는 글자</h3><p>한국어 한자음이 같아도 일본어 읽기와 뜻은 전혀 다릅니다. 헷갈리지 않도록 짝지어 익혀 보세요.</p><div class="grid rel">'
                     + ''.join(f'<a href="/k/{enc(K[j][0])}/"><span class="ch" lang="ja">{esc(K[j][0])}</span><small>{esc(K[j][6][0])}</small></a>' for j in snd)
                     + '</div>')
    learn.append('</section>')

    # 예문
    xs = d.get('x') or []
    ex_html = []
    for t, name, rd in (('on', '음독', '・'.join(on)), ('kun', '훈독', '・'.join(kun_reads(kun)))):
        lst = [x for x in xs if x.get('t') == t]
        if not lst:
            continue
        body = []
        for x in lst:
            wtext = ''.join(s[0] for s in x['w'])
            wkey = ''.join(rd or t2 for t2, rd in x['w'])
            wko = x.get('ko', '')
            sent = x.get('ja') or []
            skey = ''.join(s[0] for s in sent)
            ssay = ''.join(rd or t2 for t2, rd in sent)
            body.append(f'''<div class="exw">
      <div class="wl"><span class="word" lang="ja">{rb(x['w'], ch)}</span><span class="wko">{escKo(wko)}</span>{spk_button(kana(wkey), wkey, '단어')}</div>
      <p class="ja" lang="ja">{rb_end(sent, ch, spk_button(ssay, skey, '문장'))}</p><p class="exko">{esc(ko_yomi(sent))}</p><p class="kor">{escKo(x.get('kor',''))}</p>{rend_notes(x, ch, r)}</div>''')
        ex_html.append(f'<section class="card exs"><div class="ch2"><span class="tag {t}">{name}</span><b>예시 단어와 문장</b></div>{"".join(body)}</section>')

    # 이 글자가 들어간 다른 단어
    words = []
    have = {''.join(s[0] for s in x['w']) for x in xs}
    seenw = set()
    for wtext, wread, wko, wt in WORD_IDS.get(ch, []):
        if wtext in have or wtext in seenw or len(wtext) > 8:
            continue
        seenw.add(wtext)
        words.append((wtext, wread, wko, wt))
        if len(words) >= 12:
            break
    word_html = ''
    if words:
        items = ''.join(f'<li><b lang="ja">{esc(w)}</b> <span class="rd" lang="ja">{esc(rd)}</span> — {escKo(ko)}</li>' for w, rd, ko, _ in words)
        word_html = (f'<section class="card learn"><div class="ch2"><h2>이 글자가 들어간 다른 단어</h2><small>사이트 예문에서 모은 단어</small></div>'
                     f'<ul class="wordlist">{items}</ul></section>')

    # 관련 한자 (같은 부품)
    rel = []
    for el in [x for x in dict.fromkeys(r[7])][:3]:
        ids = [j for j in PART_IDS.get(el, []) if j != i][:16]
        if ids:
            rel.append(f'<h2><a href="/#/part/{enc(el)}">{esc(el)}</a> 그림 조각이 들어간 한자</h2><div class="grid">'
                       + ''.join(f'<a href="/k/{enc(K[j][0])}/"><span class="ch" lang="ja">{esc(K[j][0])}</span><small>{j+1} {esc(K[j][6][0])}</small></a>' for j in ids)
                       + '</div>')

    # 구조화 데이터
    ld = {
        "@context": "https://schema.org",
        "@type": "DefinedTerm",
        "name": f"{ch} ({'·'.join(eum)})",
        "description": exp,
        "inDefinedTermSet": {"@type": "DefinedTermSet", "name": "일본 상용한자 2,136자", "url": f"{SITE}/"},
        "url": url,
    }

    body = f'''<main>
<div class="topbar"><a href="/#/n{lv}">← N{lv} 목록으로</a><span class="sp"></span><a href="/">홈</a><span class="pn2">{pn}</span></div>
<section class="khead"><div class="kbig" lang="ja" aria-hidden="true">{esc(ch)}</div>
  <div class="kti"><p class="badges l{lv}"><span class="tag">JLPT N{lv}</span> 상용한자 {i+1}번 · 총 {strokes}획{f' <span class="type">{esc(typ)}문자</span>' if typ else ''}</p>
  <h1 class="kmean"><b>{esc(means[0])}</b>{(' <span>(' + esc(', '.join(means[1:])) + ')</span>') if len(means) > 1 else ''}</h1>
  <p class="sub">한국 한자음 {esc('·'.join(eum) or '—')}{(' · ' + esc(' '.join([x for x in [('음 ' + '・'.join(on)) if on else '', ('훈 ' + '・'.join(kun_reads(kun))) if kun else ''] if x]))) if (on or kun) else ''}</p></div>
  {rep_btn}</section>
<div class="kcols">
 <section class="card kpics"><div class="ch2"><h2>그림으로 보기</h2><small>눈으로 익히는 3단계 시각화</small></div>
  <div class="pics3">
   <figure>{parts_svg}<figcaption><b>그림 조각별 색 구분</b></figcaption></figure>
   <figure>{pic_img}<figcaption><b>연상 그림</b></figcaption></figure>
   <figure>{strokes_svg}<figcaption><b>획순</b> 총 {strokes}획</figcaption></figure>
  </div>
  {f'<p class="story">{flow("연상: " + pic)}</p>' if pic else ''}
  {formula}</section>
 {''.join(info)}
 {''.join(ety)}
</div>
{''.join(learn)}
<div class="sh"><h2>실전 단어 &amp; 예문 학습</h2><div class="sws"><label class="sw"><input type="checkbox" id="hidefuri"><i></i>히라가나 가리기</label><label class="sw"><input type="checkbox" id="hideko"><i></i>한글 독음</label></div></div>
<div class="excols">{''.join(ex_html)}</div>
{word_html}
{''.join(rel)}
<div class="topbar"><a href="/#/n{lv}">← N{lv} 목록으로</a><span class="sp"></span><a href="/">홈</a><span class="pn2">{pn}</span></div>
</main>
'''

    extra = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n'
    return head(title, desc, url, f'{SITE}/img/{ord(ch):x}.webp', extra) + header() + body + footer() + SCRIPT + '</body>\n</html>\n'


# ---------- 필수 4페이지 ----------
# -*- coding: utf-8 -*-

UPDATED = '2026년 12월 3일'
ABOUT_UPDATED = '2026년 12월 13일'

ABOUT = '''
<p class="crumb"><a href="/">홈</a> › <b>소개</b></p>
<h1>빛나는 일본어(키라키라니홍고) 소개</h1>
<p class="lead">일본 상용한자 2,136자를 그림과 소리로 익히는 무료 학습 사이트입니다.</p>

<p>빛나는 일본어(키라키라니홍고, キラキラ日本語)는 ¦일본어를 공부하는 사람이 ¦상용한자 2,136자를 한 자씩 확실히 익히도록 만든 웹사이트입니다.
한자 목록을 눈으로만 훑고 외우는 대신, 글자가 어떻게 만들어졌는지 그림으로 보고, 실제 문장에서 어떻게 읽고 쓰이는지를 소리로 들으며 익히는 방식을 택했습니다.
회원 가입도, 결제도 없습니다. 필요한 한자를 찾아 바로 펼쳐 보면 됩니다.</p>

<h2>한자 한 자에 담긴 것</h2>
<ul>
<li><b>음독과 훈독</b> — 일본 상용한자표에 실린 읽기를 앞에 두고, 표에 없는 읽기는 ‘표 외 읽기’로 따로 구분했습니다.</li>
<li><b>한국 한자음과 훈음</b> — ¦한국어로 이미 아는 한자음(예: 學 → 학)을 발판 삼아 ¦일본어 읽기와 뜻을 연결합니다.</li>
<li><b>모양 해설</b> — 상형·회의·형성 같은 글자 만들기 방식과 부품(그림 조각)의 역할을 풀어 썼습니다.</li>
<li><b>연상 그림</b> — 부품 자리에 그 부품의 뜻을 그린 그림을 놓아, 글자 전체를 하나의 장면으로 기억하게 합니다.</li>
<li><b>획순</b> — 획이 그어지는 순서를 애니메이션으로 보여 줍니다. 종이에 두세 번 따라 쓰면 형태가 오래 남습니다.</li>
<li><b>단어와 예문</b> — 한자마다 실제로 쓰이는 단어와 문장을 후리가나와 함께 싣고 한국어 번역을 붙였습니다.</li>
<li><b>소리</b> — 단어와 문장을 일본어 음성으로 미리 만들어 두어, 누르면 바로 들립니다.</li>
</ul>

<h2>숫자로 보기</h2>
<ul>
<li>한자 <b>2,136자</b> — N5 88자 · N4 176자 · N3 414자 · N2 429자 · N1 1,029자</li>
<li>단어와 예문 <b>6,006쌍</b></li>
<li>연상 그림 <b>2,136장</b></li>
<li>그림 조각(부품) <b>820가지</b></li>
<li>음성 <b>{{AUDIO_N}}개</b></li>
</ul>

<h2>어떻게 만들었나요</h2>
<p>한자 정보와 글자 모양은 KANJIDIC2, KanjiVG, JMdict, libhangul 한자 자료를 바탕으로 정리했고,
읽기·예문·후리가나는 표본이 아니라 전수로 검수했습니다. 검수에서 확인된 오류는 데이터에 반영해 다시 배포합니다.
그래도 사람이 만드는 자료인 만큼 틀린 곳이 남아 있을 수 있습니다. 발견하시면 <a href="/contact/">문의</a>로 알려 주세요. 확인해 고치겠습니다.</p>
<p>연상 그림과 해설, 음성은 이 사이트를 위해 따로 만들었습니다. 한자를 처음 접하는 사람도 부담 없이 시작할 수 있도록 어려운 용어는 되도록 풀어 썼습니다.</p>
<p>부품·어원 설명에 인용된 희귀 한자는 ¦하나조노 명조(Hanazono Mincho) 글리프 가운데 ¦필요한 159자만 뽑아 ¦보충 글꼴로 싣고 있습니다. 글리프 출처는 <a href="https://glyphwiki.org/wiki/GlyphWiki:License">GlyphWiki</a>(자유 이용·수정·재배포 허용)입니다.</p>

<h2>이렇게 쓰면 좋습니다</h2>
<ol>
<li>레벨별 목록에서 오늘 볼 분량을 정합니다. (<a href="/#/n5">N5</a>부터 <a href="/#/n1">N1</a>까지)</li>
<li>한자 페이지에서 그림 조각과 연상 그림, 획순을 먼저 봅니다.</li>
<li>예문을 소리 내어 따라 읽습니다.</li>
<li>암기 테스트로 확인하고, 헷갈린 한자는 다시 펼쳐 봅니다.</li>
</ol>
<p>순서와 방법을 더 자세히 알고 싶으면 <a href="/#/guide">학습 가이드</a>를 봐 주세요.</p>

<h2>운영</h2>
<p>빛나는 일본어는 개인이 만들고 운영합니다.</p>
<p>사이트는 무료이며, 운영 비용을 위해 Google AdSense 광고를 싣습니다.
광고는 학습 내용과 무관하게 표시될 수 있고, 광고를 눌러야 하는 의무는 없습니다.
개인정보 처리에 대해서는 <a href="/privacy/">개인정보처리방침</a>을, 이용 조건은 <a href="/terms/">이용약관</a>을 봐 주세요.</p>
<p class="updated">최종 수정 {{ABOUT_UPDATED}}</p>
'''.replace('{{ABOUT_UPDATED}}', ABOUT_UPDATED).replace('{{AUDIO_N}}', f'{len(AUDIO):,}')

CONTACT = '''
<p class="crumb"><a href="/">홈</a> › <b>문의</b></p>
<h1>문의</h1>
<p class="lead">사이트에 대해 궁금한 점이나 고칠 곳을 알려 주세요.</p>

<p>이메일 <b><a href="mailto:kirakiranihongo@gmail.com">kirakiranihongo@gmail.com</a></b> 으로 보내 주시면 확인합니다.
보통 2~3일 안에 답장 드리지만, 주말이나 명절에는 늦어질 수 있습니다.</p>

<h2>이런 내용을 보내 주세요</h2>
<ul>
<li><b>오탈자와 오류</b> — 화면에 보이는 한자와 ¦페이지 주소(예: https://kirakiranihongo.com/k/枠/)를 ¦함께 적어 주시면 빨리 찾습니다.
읽기, 뜻, 후리가나, 한국어 번역 중 어느 부분이 틀렸는지 알려 주세요.</li>
<li><b>소리가 나지 않거나 화면이 깨질 때</b> — 쓰시는 기기와 브라우저를 적어 주세요. (예: 아이폰 사파리, 윈도우 크롬)</li>
<li><b>학습 기능 건의</b> — 있었으면 하는 기능, 헷갈리는 부분, 설명이 어려운 곳.</li>
<li><b>저작권</b> — 권리자이시고 게시된 자료의 이용 중단을 원하시면 해당 페이지 주소와 권리 관계를 알려 주세요. 확인 후 조치하겠습니다.</li>
<li><b>제휴·광고</b> — 사이트 성격에 맞는 학습·교육 관련 제안만 검토합니다.</li>
</ul>

<h2>답장이 늦어질 수 있는 경우</h2>
<p>개별 한자의 학습 순서나 시험 대비 상담처럼 ¦답이 하나로 정해지지 않는 질문에는 ¦짧게 답하거나 답장이 늦을 수 있습니다.
사이트에 실린 내용에 대한 확인과 수정 요청을 우선해서 봅니다.</p>

<h2>보내지 말아 주세요</h2>
<p>주민등록번호, 카드 번호, 비밀번호처럼 민감한 정보는 보내지 마세요.
이 사이트는 회원 가입도 결제도 없으므로, 그런 정보를 요청하는 일은 없습니다.</p>
<p class="updated">최종 수정 {{UPDATED}}</p>
'''.replace('{{UPDATED}}', UPDATED)

PRIVACY = '''
<p class="crumb"><a href="/">홈</a> › <b>개인정보처리방침</b></p>
<h1>개인정보처리방침</h1>
<p class="lead">빛나는 일본어(kirakiranihongo.com)는 이용자의 개인정보를 소중히 다루며, 아래와 같이 처리 방침을 밝힙니다.</p>

<h2>1. 수집하는 정보</h2>
<p>이 사이트는 회원 가입 기능이 없고, 이름·전화번호·주소 같은 개인정보를 입력받지 않습니다.
다만 서비스를 운영하는 과정에서 아래 정보가 자동으로 만들어지거나 이용자의 브라우저에 저장됩니다.</p>
<ul>
<li><b>접속 기록</b> — 웹 서버와 호스팅(GitHub Pages)이 남기는 접속 IP, 브라우저 종류, 방문 시각, 요청한 페이지 주소. 보안과 오류 확인을 위한 것입니다.</li>
<li><b>브라우저 저장소</b> — 학습 진도(본 한자 표시), 일본어 읽기 표시 여부 같은 설정을 이용자의 브라우저 저장소(localStorage)에 저장합니다.
이 값은 서버로 보내지 않으며, 브라우저 데이터를 지우면 함께 사라집니다.</li>
<li><b>문의 메일</b> — 이용자가 문의를 보내면 그때 적어 주신 이메일 주소와 내용을 받습니다.</li>
</ul>

<h2>2. 이용 목적</h2>
<ul>
<li>학습 페이지와 음성 등 서비스 제공</li>
<li>화면 오류와 접속 문제 확인</li>
<li>문의 응대</li>
<li>광고 게재와 이용 현황 확인(개인을 알아볼 수 없는 형태)</li>
</ul>
<p>위 목적 밖으로 이용하지 않으며, 이용자의 정보를 판매하거나 제3자에게 제공하지 않습니다. 법령에 따라 요구받는 경우는 예외입니다.</p>

<h2>3. 쿠키와 광고</h2>
<p>이 사이트는 Google AdSense로 광고를 게재합니다. Google을 포함한 제3자 공급업체는 ¦쿠키를 사용해 ¦이용자의 이전 방문 기록에 기반한 광고(맞춤형 광고)를 표시할 수 있습니다.</p>
<ul>
<li>Google은 광고 쿠키를 사용해 이 사이트와 다른 사이트의 방문 기록에 따라 광고를 게재합니다.</li>
<li>맞춤형 광고를 원하지 않으면 <a href="https://adssettings.google.com" target="_blank" rel="noopener">adssettings.google.com</a>에서 끌 수 있습니다.
광고 자체는 계속 표시되지만, 이용자의 관심사에 맞춘 광고는 나오지 않습니다.</li>
<li>Google의 광고 기술에 대한 자세한 내용은 <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener">policies.google.com/technologies/ads</a>를 참고하세요.</li>
<li>브라우저 설정에서 쿠키를 모두 막을 수도 있습니다. 다만 학습 진도 저장 같은 기능이 제대로 동작하지 않을 수 있습니다.</li>
<li>유럽 경제 지역 등 일부 지역에서는 광고 게재 전에 동의를 묻는 안내가 표시될 수 있습니다.</li>
</ul>

<h2>4. 보관과 파기</h2>
<p>문의 메일은 처리 목적을 다한 뒤 지체 없이 파기합니다. 다만 분쟁 대응이나 법령상 보존이 필요한 경우에는 해당 기간 동안 보관할 수 있습니다.
접속 기록은 호스팅 제공자의 보관 정책을 따릅니다.</p>

<h2>5. 이용자의 권리</h2>
<p>이용자는 자신의 정보에 대한 열람·정정·삭제를 요청할 수 있습니다. 문의 메일로 알려 주시면 확인 후 처리합니다.
브라우저에 저장된 학습 진도와 설정은 이용자가 브라우저 설정에서 직접 지울 수 있습니다.</p>

<h2>6. 아동의 개인정보</h2>
<p>이 사이트는 만 14세 미만 아동을 대상으로 개인정보를 따로 수집하지 않습니다.</p>

<h2>7. 안전성 확보 조치</h2>
<p>사이트는 HTTPS로만 접속되며, 개인정보를 저장하는 자체 데이터베이스를 운영하지 않습니다.</p>

<h2>8. 개인정보 관련 문의처</h2>
<p>개인정보 처리와 관련한 문의는 <a href="mailto:kirakiranihongo@gmail.com">kirakiranihongo@gmail.com</a> 으로 보내 주세요.</p>

<h2>9. 방침의 변경</h2>
<p>내용이 바뀌면 이 페이지에 바뀐 내용과 시행일을 적어 알립니다. 이용자에게 중요한 변경은 시행 전에 미리 알립니다.</p>
<p class="updated">시행일 {{UPDATED}}</p>
'''.replace('{{UPDATED}}', UPDATED)

TERMS = '''
<p class="crumb"><a href="/">홈</a> › <b>이용약관</b></p>
<h1>이용약관</h1>

<h2>제1조 (목적)</h2>
<p>이 약관은 빛나는 일본어(kirakiranihongo.com, 이하 “사이트”)의 학습 서비스에 대해, 이용 조건과 운영자와 이용자의 권리·의무를 정하는 것을 목적으로 합니다.</p>

<h2>제2조 (정의)</h2>
<ul>
<li>“사이트”란 운영자가 인터넷으로 제공하는 일본어·한자 학습 웹페이지와 그에 딸린 자료를 말합니다.</li>
<li>“이용자”란 사이트에 접속해 서비스를 이용하는 사람을 말합니다.</li>
<li>“콘텐츠”란 사이트에 실린 한자 해설, 연상 그림, 음성, 예문 번역, 그 밖의 자료를 말합니다.</li>
</ul>

<h2>제3조 (약관의 효력과 변경)</h2>
<p>이 약관은 사이트에 게시함으로써 효력이 생깁니다. 운영자는 필요하면 약관을 바꿀 수 있고, 바뀐 약관은 게시한 때부터 적용됩니다.
이용자에게 불리한 중요한 변경은 시행일과 이유를 함께 알립니다.</p>

<h2>제4조 (서비스의 내용)</h2>
<p>사이트는 일본 상용한자 2,136자의 읽기·뜻·모양 해설·연상 그림·획순·단어와 예문·음성을 제공합니다.
서비스는 무료이며, 운영자는 사전 예고 없이 내용을 더하거나 바꿀 수 있습니다.</p>

<h2>제5조 (서비스의 중단)</h2>
<p>서버나 호스팅 점검, 설비 고장, 통신 장애, 천재지변, 그 밖에 운영상 필요한 경우 ¦서비스의 전부나 일부를 잠시 멈출 수 있습니다.
운영자는 중단으로 이용자에게 생긴 손해에 대해 책임지지 않습니다. 다만 가능한 경우에는 미리 알립니다.</p>

<h2>제6조 (지식재산권)</h2>
<p>사이트가 직접 만든 콘텐츠(한자 해설, 연상 그림, 음성, 번역, 화면 구성)의 저작권은 운영자에게 있습니다.
개인 학습을 위한 열람과 인쇄는 자유롭게 하실 수 있습니다. 다만 출처를 밝히지 않은 복제·배포, 상업적 이용, ¦사이트 전체를 복제한 다른 사이트나 앱 제작은 허락하지 않습니다.</p>

<h2>제7조 (외부 자료의 라이선스)</h2>
<p>한자 정보, 글자 모양, 예문, 단어 급수 데이터 일부는 아래 자료를 바탕으로 했으며, 각 자료의 라이선스를 따릅니다.</p>
<ul>
<li>KANJIDIC2, JMdict — Electronic Dictionary Research and Development Group, CC BY-SA 4.0</li>
<li>KanjiVG — Ulrich Apel, CC BY-SA 3.0</li>
<li>libhangul 한자 자료 — Choe Hwanjin, BSD</li>
<li>예문 일부: Tatoeba — CC BY 2.0 FR</li>
<li>JLPT 단어 급수: Jonathan Waller — CC BY, open-anki-jlpt-decks — MIT</li>
</ul>
<p>이 자료를 다시 사용하려면 원 저작자의 라이선스 조건을 확인해 주세요.</p>

<h2>제8조 (금지 행위)</h2>
<ul>
<li>사이트의 자료를 자동화된 방법으로 대량 수집(크롤링·스크래핑)하는 행위</li>
<li>자료를 복제해 다른 사이트나 앱에 그대로 올리는 행위</li>
<li>서비스 운영을 방해하거나 서버에 지나친 부담을 주는 행위</li>
<li>다른 사람의 저작권·초상권 등 권리를 침해하는 행위</li>
<li>법령이나 공공질서에 어긋나는 행위</li>
</ul>

<h2>제9조 (면책)</h2>
<p>사이트의 내용은 학습을 돕기 위한 참고 자료입니다. 운영자는 내용의 정확성과 완전성을 보장하지 않으며,
일본어 시험 결과나 학습 성과를 보장하지 않습니다. 자료의 오류로 이용자에게 생긴 손해에 대해 운영자는
고의나 중대한 과실이 없는 한 책임지지 않습니다. 오류를 발견하시면 <a href="/contact/">문의</a>로 알려 주세요. 확인해 고치겠습니다.</p>

<h2>제10조 (광고)</h2>
<p>사이트는 운영 비용을 위해 Google AdSense 광고를 게재합니다. 광고 내용은 광고 제공자가 정하며,
운영자는 광고된 상품이나 서비스에 대해 책임지지 않습니다.</p>

<h2>제11조 (준거법과 분쟁)</h2>
<p>이 약관은 대한민국 법에 따라 해석합니다. 사이트 이용과 관련해 다툼이 생기면 운영자와 이용자가 성실히 협의해 해결하고,
협의가 되지 않으면 관할 법원에 따릅니다.</p>

<h2>제12조 (문의)</h2>
<p>약관에 대한 문의는 <a href="mailto:kirakiranihongo@gmail.com">kirakiranihongo@gmail.com</a> 으로 보내 주세요.</p>

<p class="updated">이 약관은 {{UPDATED}}부터 시행합니다.</p>
'''.replace('{{UPDATED}}', UPDATED)

PAGES = {
    'about': ('빛나는 일본어(키라키라니홍고) 소개 · 일본 상용한자 2,136자를 그림과 소리로', ABOUT,
              '일본 상용한자 2,136자를 연상 그림·획순·음성·예문으로 익히는 무료 학습 사이트, 빛나는 일본어(키라키라니홍고, キラキラ日本語)를 소개합니다.'),
    'contact': ('문의 · 빛나는 일본어', CONTACT,
                '빛나는 일본어에 오탈자, 오류, 학습 기능 건의, 저작권, 제휴 문의를 보내는 방법을 안내합니다.'),
    'privacy': ('개인정보처리방침 · 빛나는 일본어', PRIVACY,
                '빛나는 일본어의 개인정보 수집 항목, 쿠키와 Google AdSense 광고, 보관과 파기, 이용자 권리를 안내합니다.'),
    'terms': ('이용약관 · 빛나는 일본어', TERMS,
              '빛나는 일본어 무료 학습 서비스의 이용 조건, 지식재산권, 금지 행위, 면책 조항을 정한 약관입니다.'),
}

# ---------- 급수 목록·가이드·첫 화면 고정 글 (2026-12-24 애드센스 재심사 대비) ----------
# 첫 화면과 급수 목록·가이드는 원래 자바스크립트로만 그려져, 스크립트를 돌리지 않는 크롤러에는 빈 페이지로 보였다.
LVNAME = {5: '입문', 4: '초급', 3: '중급', 2: '중상급', 1: '고급'}
LVTEXT = {
    5: 'JLPT N5는 일본어를 처음 배우는 사람이 가장 먼저 만나는 한자입니다. 日·月·人·山처럼 사물의 모양을 본뜬 글자가 많고, 이 글자들이 뒤에 나오는 복잡한 한자의 그림 조각이 됩니다. 숫자, 요일, 방향, 가족처럼 생활에서 매일 쓰는 낱말이 여기에 모여 있으니, 읽기와 뜻을 함께 소리 내어 익혀 두면 N4부터가 훨씬 쉬워집니다.',
    4: 'JLPT N4는 일상 회화와 짧은 글에 자주 나오는 한자입니다. N5에서 배운 글자가 그림 조각으로 다시 나오기 때문에, 처음 보는 글자도 조각을 나누어 보면 뜻을 짐작할 수 있습니다. 동사와 형용사에 붙는 훈독이 늘어나는 단계라서, 예문 속에서 어떻게 읽히는지 함께 보는 것이 좋습니다.',
    3: 'JLPT N3는 신문 기사와 책을 읽기 시작할 때 꼭 필요한 한자입니다. 같은 소리부를 가진 글자가 많아져서, 소리부가 같은 글자끼리 묶어 보면 음독을 한꺼번에 익힐 수 있습니다. 뜻이 비슷한 글자와 모양이 닮은 글자를 구별하는 연습도 이 단계에서 시작합니다.',
    2: 'JLPT N2는 비즈니스 문서와 뉴스에서 자주 보는 한자입니다. 추상적인 뜻을 가진 글자가 늘어나므로, 연상 그림과 이야기로 뜻을 붙잡아 두는 방법이 특히 도움이 됩니다. 두 글자 이상이 모인 한자어의 읽기를 예문과 함께 익혀 보세요.',
    1: 'JLPT N1은 상용한자 2,136자를 완성하는 심화 한자입니다. 자주 쓰이지 않는 글자도 있지만, 대부분은 앞 단계에서 익힌 그림 조각의 조합입니다. 모양 해설에서 의미부와 소리부를 확인하면 낯선 글자도 구조가 보입니다.',
}

LVSHORT = {5: '일본어를 처음 배우는 사람이 가장 먼저 만나는 한자입니다.', 4: '일상 회화와 짧은 글에 자주 나오는 한자입니다.', 3: '신문 기사와 책을 읽기 시작할 때 꼭 필요한 한자입니다.',
           2: '비즈니스 문서와 뉴스에서 자주 보는 한자입니다.', 1: '상용한자 2,136자를 완성하는 심화 한자입니다.'}

def _yomi(r):
    return '・'.join(x for x in [(jo(r, 3) or [''])[0], kana((jo(r, 4) or [''])[0])] if x)

def level_page(l):
    ids = [i for i, r in enumerate(K) if r[1] == l]
    title = f'JLPT N{l} 한자 {len(ids):,}자 목록 · 훈음과 읽기 | 빛나는 일본어'
    desc = f'JLPT N{l} {LVNAME[l]} 과정 일본 상용한자 {len(ids):,}자를 훈음, 음독·훈독과 함께 한눈에 보는 목록입니다. 글자를 누르면 연상 그림, 획순, 음성, 예문을 볼 수 있습니다.'
    cards = ''.join(
        f'<div class="kc"><a href="/k/{enc(K[i][0])}/" title="{esc((K[i][6] or [""])[0])}"><span class="ch" lang="ja">{K[i][0]}</span>'
        f'<span class="kno">{i + 1} <b>{esc((K[i][5] or [""])[0])}</b></span><small lang="ja">{esc(_yomi(K[i]))}</small></a></div>' for i in ids)
    others = ' · '.join(f'<a href="/n{x}/">N{x} {LVNAME[x]}</a>' for x in (5, 4, 3, 2, 1) if x != l)
    body = (f'<section class="lvhead l{l}"><div class="crumb"><a href="/">홈</a> › <b>JLPT N{l} 한자</b><span class="tag">{LVNAME[l]} 과정</span></div>'
            f'<div class="lvtop"><div><h1>JLPT N{l} 한자 <em>{len(ids):,}자</em></h1><p>{LVTEXT[l]}</p>'
            f'<p>아래 목록에서 글자를 누르면 그림 조각별 색 구분, 연상 그림, 획순, 음성, 예문이 담긴 상세 페이지가 열립니다. '
            f'암기 체크와 실력 테스트는 <a href="/#/n{l}">학습 화면</a>에서 할 수 있습니다. 다른 급수: {others} · <a href="/guide/">공부 가이드</a></p></div></div></section>\n'
            f'<div class="kgrid">{cards}</div>')
    return head(title, desc, f'{SITE}/n{l}/') + header() + '<main>' + body + '</main>\n' + footer() + '</body>\n</html>\n'

GUIDE = (
    '<p class="crumb"><a href="/">홈</a> › <b>공부 가이드</b></p>\n<h1>한자 공부 가이드</h1>\n'
    '<p class="lead">상용한자 2,136자를 통째로 외우지 않고, 그림 조각과 이야기로 익히는 순서를 안내합니다.</p>\n'
    '<h2>1. 그림 조각부터 익히기</h2>\n<p>한자는 대부분 몇 개의 그림 조각이 모여 만들어집니다. 예를 들어 支는 十(가지)와 又(손)으로 이루어집니다. 가지를 든 손이라는 그림에서 “받치다, 지탱하다”라는 뜻이 나옵니다. 이렇게 조각의 뜻을 알면 새 글자를 만날 때마다 처음부터 외울 필요가 없습니다. <a href="/#/parts">그림 조각 색인</a>에서 자주 쓰이는 조각을 먼저 훑어보세요. 氵(물), 扌(손), 木(나무), 言(말)처럼 ¦수십 글자에 되풀이해 나오는 조각 스무 개 남짓만 알아도 ¦한자가 훨씬 덜 낯설어집니다.</p>\n'
    '<h2>2. 그림으로 연상하기</h2>\n<p>각 한자 페이지의 “연상 그림”은 그림 조각 자리에 그 조각이 뜻하는 그림을 놓은 것입니다. 조각별로 색을 나눈 그림과 나란히 보면서, 조각들이 어떻게 하나의 뜻으로 이어지는지 ¦연상 문장을 소리 내어 읽어 보세요. 明은 낮의 해(日)와 밤의 달(月)이 함께 세상을 밝힌다는 이야기로 기억합니다. 사이트에 있는 문장이 와닿지 않으면 자기만의 이야기로 바꾸어도 좋습니다. 직접 만든 이야기가 가장 오래 남습니다.</p>\n'
    '<h2>3. 획순은 손으로</h2>\n<p>눈으로만 본 글자는 금방 흐려집니다. 획순 애니메이션을 한 번 보고 종이에 두세 번 따라 써 보세요. 위에서 아래로, 왼쪽에서 오른쪽으로 쓰는 큰 원칙만 익혀도 처음 보는 글자의 획순을 대부분 맞힐 수 있습니다. 쓸 때 조각 이름을 속으로 말하면서 쓰면 모양과 뜻이 함께 굳습니다.</p>\n'
    '<h2>4. 읽기는 낱말과 예문으로</h2>\n<p>음독과 훈독을 글자 하나에 붙여 따로 외우면 금방 섞입니다. 페이지 아래의 단어와 예문에서 실제로 어떻게 읽히는지 음성으로 들으며 익히세요. 한국 한자음을 아는 사람은 큰 도움을 받습니다. 한국어로 “학”이라고 읽는 学이 일본어로 ガク인 것처럼 소리가 규칙적으로 대응하는 경우가 많기 때문입니다. 소리부가 같은 글자는 음독도 같은 경우가 많으니 “같은 소리 한자” 묶음도 함께 보세요.</p>\n'
    '<h2>5. 공부하는 순서</h2>\n<p>처음이라면 <a href="/n5/">N5</a>부터 시작해 <a href="/n4/">N4</a>, <a href="/n3/">N3</a>, <a href="/n2/">N2</a>, <a href="/n1/">N1</a> 순서로 올라가세요. 급수 화면의 “그림 조각 먼저 보기”는 획수가 적어 다른 글자의 조각이 되는 글자부터 보여 줍니다. 하루에 새 글자 10~20자를 보고, 다음 날 전날 본 글자를 먼저 다시 본 뒤 새 글자로 넘어가는 방식을 권합니다. 한 번에 완벽히 외우려 하기보다 여러 번 돌려 보는 편이 효과가 큽니다.</p>\n'
    '<h2>6. 테스트로 확인하기</h2>\n<p><a href="/#/test">암기 테스트</a>는 20문제씩 무작위로 나옵니다. 틀린 글자는 상세 페이지로 돌아가 연상 그림을 다시 보고, 외운 글자에는 별표로 암기 체크를 해 두면 급수별 달성률을 확인할 수 있습니다. 헷갈리는 글자는 “비슷한 한자” 묶음에서 닮은 글자와 나란히 놓고 어느 조각이 다른지 찾아보세요.</p>\n'
    '<h2>7. 단어 앱에서 글씨체 바꾸기</h2>\n<p>같은 한자도 글씨체가 바뀌면 ¦낯설게 보일 수 있습니다. 단어 앱에서는 카드 오른쪽 위 톱니바퀴(⚙)를 눌러 ¦일본어 글씨체를 고를 수 있습니다. “기본”은 획이 또렷한 글씨입니다. “시험지폰트”는 시험지처럼 획 끝이 뾰족한 글씨입니다. “둥근 글씨”는 획이 둥글고 부드러운 글씨입니다. 평소에는 편한 글씨로 익히고, 시험 전에는 시험지폰트로 바꾸어 ¦눈에 익혀 두세요.</p>\n'
)
PAGES['guide'] = ('한자 공부 가이드 · 그림 조각과 연상으로 상용한자 익히기 | 빛나는 일본어', GUIDE,
                  '일본 상용한자 2,136자를 그림 조각, 연상 그림, 획순, 예문으로 익히는 순서와 요령을 안내하는 공부 가이드입니다.')

HOME_A, HOME_B = '<!--home-static-->', '<!--/home-static-->'

def home_static():
    cnt = {l: sum(1 for r in K if r[1] == l) for l in (5, 4, 3, 2, 1)}
    lv = ''.join(f'<li><a href="/n{l}/"><b>JLPT N{l} 한자 {cnt[l]:,}자</b></a> — {LVNAME[l]} 과정. {LVSHORT[l]}</li>' for l in (5, 4, 3, 2, 1))
    return doc_wrap(HOME_A + '<section class="hero" id="home-static"><div><span class="pill">눈으로 보고 원리로 이해하는 한자 학습</span>\n'
            '<h1>일본어 상용한자 <em>2,136자</em><br>그림으로 머릿속에 반짝!</h1>\n'
            '<p class="lead">빛나는 일본어(키라키라니홍고)는 일본 상용한자 2,136자를 한 자씩 그림과 소리로 익히는 무료 학습 사이트입니다. 한자마다 그림 조각별 색 구분, 연상 그림, 획순 애니메이션, 음독·훈독, 한국 한자음, 단어와 예문, 일본어 음성을 담았습니다.</p>\n'
            f'<h2>급수별 한자 목록</h2><ul>{lv}</ul>\n'
            '<h2>처음이라면</h2><p>한자는 사물을 본뜬 그림 조각의 조합입니다. <a href="/guide/">한자 공부 가이드</a>에서 그림 조각부터 익히는 순서를 읽어 보고, <a href="/n5/">N5 한자</a>부터 시작해 보세요. 사이트를 만든 까닭과 자료의 출처는 <a href="/about/">소개</a>에 적어 두었습니다.</p>\n'
            '</div></section>' + HOME_B)

def build_home():
    p = os.path.join(ROOT, 'index.html')
    s = open(p, encoding='utf-8').read()
    a, b = s.index('<main id="app" tabindex="-1">') + len('<main id="app" tabindex="-1">'), s.index('</main>')
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(s[:a] + home_static() + s[b:])

def build_levels():
    for l in (5, 4, 3, 2, 1):
        d = os.path.join(ROOT, f'n{l}')
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(level_page(l))

def build_ads():
    # 애드센스 게시자 확인 파일. head() 의 ca-pub 번호와 같아야 한다
    with open(os.path.join(ROOT, 'ads.txt'), 'w', encoding='utf-8') as f:
        f.write('google.com, pub-5191355801401899, DIRECT, f08c47fec0a437fb\n')


def doc_page(slug):
    title, body, desc = PAGES[slug]
    url = f'{SITE}/{slug}/'
    return head(title, desc, url, ads=slug in ('about', 'guide')) + header() + '<main class="doc">' + doc_wrap(body) + '</main>\n' + footer() + FIT_SCRIPT + '</body>\n</html>\n'


# ---------- 파일 쓰기 ----------
# -*- coding: utf-8 -*-
def build_kanji(only=None):
    n = 0
    targets = [only] if only else [r[0] for r in K]
    for ch in targets:
        d = os.path.join(ROOT, 'k', ch)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(kanji_page(ch))
        n += 1
    return n

def build_docs():
    for slug in PAGES:
        d = os.path.join(ROOT, slug)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(doc_page(slug))

def build_robots():
    with open(os.path.join(ROOT, 'robots.txt'), 'w', encoding='utf-8') as f:
        f.write('User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n' % SITE)

def build_sitemap():
    import datetime
    today = '2026-12-03'
    kanji_today = '2026-12-07'  # 2,136자 개별 페이지 제목·설명에 '일본 한자'를 넣어 실제로 고친 날
    urls = [(f'{SITE}/', today), (f'{SITE}/about/', today), (f'{SITE}/contact/', today),
            (f'{SITE}/privacy/', today), (f'{SITE}/terms/', today)]
    urls[0] = (f'{SITE}/', '2026-12-24')
    urls += [(f'{SITE}/guide/', '2026-12-24')] + [(f'{SITE}/n{l}/', '2026-12-24') for l in (5, 4, 3, 2, 1)]
    urls += [(f'{SITE}/k/{enc(r[0])}/', kanji_today) for r in K]
    body = ''.join(f'<url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n' for u, d in urls)
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + '</urlset>\n')
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8') as f:
        f.write(xml)
    return len(urls)

if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if what in ('all', 'kanji'):
        print('kanji', build_kanji(sys.argv[2] if len(sys.argv) > 2 else None))
    if what in ('all', 'docs'):
        build_docs(); build_levels(); build_home(); build_ads(); print('docs 5, levels 5, home, ads.txt')
    if what in ('all', 'robots'):
        build_robots(); print('robots')
    if what in ('all', 'sitemap'):
        print('sitemap', build_sitemap())
