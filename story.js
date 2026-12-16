let game, frame
function initialGame() {
  return {
    id: 'open',
    spots: 0,
    promise: false,
    released: false,
    leak: false,
    exposed: false,
    broken: false,
    apology: false,
  }
}
const C = (text, zh, fn, pat) => ({ text, zh, fn, pat }),
  goto =
    (id, vals = {}) =>
    () =>
      Object.assign(game, vals, { id })
function scene() {
  let g = game
  const A = (time, place, setup, ids, opts, extras = {}) => ({
    time,
    place,
    setup,
    ids: ids ? ids.split(' ') : [],
    opts,
    ...extras,
  })
  const J = '露台 · June 和你',
    L = '门外 · Leo 和你'
  const ask = C('Why me?', '为什么是我？', goto('why'), /why|how come|为什么|干嘛/)
  const tell = C(
    'Leo wants to ask you out.',
    '说出 Leo 的秘密',
    goto('spill', { leak: true }),
    /likes? you|loves? you|ask you out|crush|into you|喜欢你|想约你/,
  )
  switch (g.id) {
    case 'open':
    case 'more':
      return A(
        'FRI   21:48',
        L,
        g.id === 'open'
          ? 'Leo 带你来海边过周末。刚出厨房，他就把门带上了。'
          : 'Leo 看了一眼屋里的 June。',
        g.id === 'open' ? 'l0 l1' : 'l12',
        [
          C(
            "Sure. I'll go with Tess.",
            '答应让座',
            goto('afterLeo', { promise: true, refusal: false }),
            /sure|of course|deal|tess|yes|yeah|absolutely|okay|ok\b|promise|fine|答应|行啊|可以/,
          ),
          C(
            "I can't promise that.",
            '先不答应',
            goto('afterLeo', { refusal: true }),
            /can.t|cannot|won.t|no\b|sorry|nah|not|rather|don.t|不|拒绝/,
          ),
          g.id === 'open'
            ? C('Does she like you back?', '先问问他', goto('more'), /like|feel|why|crush|back|喜欢/)
            : C(
                "Your secret's safe with me.",
                '只承诺保密',
                goto('afterLeo'),
                /secret|between us|safe|保密/,
              ),
        ],
      )
    case 'afterLeo':
      return A(
        'FRI   21:49',
        L,
        '屋里传来开门声。Leo 朝你使了个眼色。',
        g.promise ? 'l2' : g.refusal ? 'l3' : 'l4',
        [C('去露台透口气', 'June 在外面', goto('dad'))],
        { nav: true },
      )
    case 'dad':
      return A(
        'FRI   21:56',
        J,
        '上次聚会，你说起曾用十八个假名给爸爸的歌点播。话没讲完，就被大家打断了。',
        'j0',
        [
          C(
            'No. He thinks he has fans.',
            '他还蒙在鼓里',
            goto('invite', { dad: 'no' }),
            /no\b|nope|never|didn.t|hasn.t|fans|不知|没有|没发现/,
          ),
          C(
            'Yeah. He recognized my voice.',
            '他听出是我了',
            goto('invite', { dad: 'yes' }),
            /yes|yeah|yep|he did|recognized|knew|found out|知道|听出来/,
          ),
          C('Wait, you remember that?', '她居然还记得', goto('invite'), /remember|wait|what|how|记得/),
        ],
      )
    case 'invite':
    case 'why':
      return A(
        'FRI   21:58',
        J,
        '她把车钥匙在指间转了一圈。',
        g.id === 'why' ? 'j3' : g.dad ? 'j12 j2' : 'j1 j2',
        [
          ...(g.id === 'invite' ? [ask] : []),
          C('Give me a minute.', '先回屋看看', goto('hall'), /minute|second|wait|think|later|等|想想/),
          C(
            "I'd love to ride with you.",
            '想跟她走',
            goto('confirm', { pref: 'P' }),
            /i.d love|yes|with you|sure|okay|love to|愿意|跟你/,
          ),
          ...(g.id === 'why' ? [tell] : []),
        ],
      )
    case 'hall': {
      let opts = []
      if (!g.k)
        opts.push(
          C('进厨房找 Tess', '问问后座的箱子', goto('kitchen', { k: true, spots: g.spots + 1 })),
        )
      if (!g.l)
        opts.push(
          C(
            '追上 Leo',
            g.promise ? '可以当面改口' : '把事情说清楚',
            goto('leo', { l: true, spots: g.spots + 1 }),
          ),
        )
      opts.push(C('回到 June 身边', '决定明早怎么走', goto('confirm')))
      return A(
        'FRI   22:10',
        '厨房门口',
        '你还可以找 ' + (2 - g.spots) + ' 个人单独聊聊。',
        null,
        opts,
        { nav: true, title: '还有谁没睡？', body: 'Leo 说，June 的后座堆满了器材。', bg: 'kitchen' },
      )
    }
    case 'kitchen':
      return A(
        'FRI   22:16',
        '厨房 · 只有 Tess 和你',
        '你问起 June 车里的器材。Tess 擦了擦手。',
        't0',
        [
          C('So the back seat is empty?', '私下问 June', goto('boxes'), /empty|seat|back|why|空|座/),
          C(
            "Leo's got a crush on her.",
            '只告诉 Tess',
            goto('tess', { toldT: true }),
            /crush|leo|likes her|喜欢/,
          ),
          C(
            'Thanks. Good to know.',
            '回门口',
            goto(g.spots >= 2 ? 'confirm' : 'hall'),
            /thanks|okay|cool|know|谢谢/,
          ),
        ],
      )
    case 'tess':
      return A(
        'FRI   22:17',
        '厨房 · 只有 Tess 和你',
        'June 在外面，没有听见。',
        't3',
        [C('回门口', '', goto(g.spots >= 2 ? 'confirm' : 'hall'))],
        { nav: true },
      )
    case 'leo': {
      let opts = [
        g.promise
          ? C(
              "I've changed my mind. I might go with her.",
              '收回承诺',
              goto('leoDone', { released: true }),
              /change|mind|her|june|can.t|sorry|改|对不起/,
            )
          : C('I might ride with June.', '跟他说实话', goto('leoDone'), /june|ride|her|去/),
        C(
          "I'll go with Tess. You ask her.",
          '让他自己开口',
          goto('leoDone', { promise: true, released: false }),
          /tess|promise|yourself|ask|答应/,
        ),
      ]
      if (g.toldT)
        opts.push(
          C(
            'I told Tess you like June.',
            '承认泄密',
            goto('leoDone', { exposed: true }),
            /told|mentioned|said|告诉/,
          ),
        )
      return A('FRI   22:20', L, 'Leo 正一个人对着车窗练习开场白。', 'l4', opts)
    }
    case 'leoDone':
      return A(
        'FRI   22:21',
        L,
        '他说完，把视线移回车窗。',
        g.exposed ? 'l9' : g.promise && !g.released ? 'l2' : 'l6',
        [C('回门口', '', goto(g.spots >= 2 ? 'confirm' : 'hall'))],
        { nav: true },
      )
    case 'boxes':
      return A('FRI   22:32', J, '你告诉 June，Tess 早就把箱子搬走了。', 'j4', [
        C('I wanted that too.', '我也是', goto('confirm', { pref: 'P' }), /too|same|yes|want|也是/),
        tell,
        C(
          'I should talk to Leo first.',
          '先回门口',
          goto(g.spots >= 2 ? 'confirm' : 'hall'),
          /talk|later|first|leo|回/,
        ),
      ])
    case 'confirm':
      return A(
        'FRI   22:55',
        J,
        g.promise && !g.released
          ? '你还没跟 Leo 收回承诺。June 在等你最后的答复。'
          : g.released
            ? '你已经跟 Leo 说开了。现在只剩你自己的决定。'
            : '明早五点四十，两辆车出发去码头。',
        'j13',
        [
          C(
            'Yes. Save me that seat.',
            '和 June 同车',
            () => lock('P'),
            /sure|yes|yeah|save|i will|i.ll come|with you|love to|okay|i.m in|跟你|好啊/,
          ),
          C('Can Leo ride with you instead?', '让 Leo 自己问', () => lock('L'), /leo|him|instead|让他/),
          C(
            "I'll meet you at the pier.",
            '码头见',
            () => lock('S'),
            /no\b|nope|pier|meet|tess|alone|i can.t|i won.t|码头|不了/,
          ),
          tell,
        ],
      )
    case 'spill':
      return A('FRI   22:56', J, 'June 把钥匙攥进手心，朝门口看了一眼。', 'j14', [
        C("No. I shouldn't have said that.", '向她道歉', () => lock('S'), /no|sorry|shouldn|抱歉/),
        C('Ask him yourself.', '让她自己问', () => lock('S'), /ask|him|问/),
      ])
    case 'board': {
      let opt = [C('睡吧，明早见', '出发去码头', goto('morning'))]
      if (g.broken && !g.exposed)
        opt.unshift(
          C(
            "I'm sorry. I let you down.",
            '向 Leo 道歉',
            goto('apologize', { apology: true }),
            /sorry|apolog|down|对不起/,
          ),
        )
      if ((g.leak || g.toldT) && !g.exposed)
        opt.unshift(
          C(
            g.leak ? 'I told June how you feel.' : 'I told Tess about June.',
            '告诉 Leo 真相',
            goto('apologize', { exposed: true }),
            /told|said|tess|june|说了/,
          ),
        )
      let line = g.seat === 'P' ? 'j5' : g.seat === 'L' ? 'l13 j6' : g.leak ? 'j8' : 'j7'
      return A(
        'FRI   23:00',
        '冰箱上的车表',
        board(),
        line + (g.exposed ? '' : g.broken ? ' l5' : g.seat === 'L' ? ' l8' : ''),
        opt,
        {
          nav: opt.length === 1,
          bg: 'kitchen',
          who: g.broken && !g.exposed ? 'Leo' : g.seat === 'L' ? 'Leo' : 'June',
        },
      )
    }
    case 'apologize':
      return A(
        'FRI   23:05',
        L,
        '你没有改动车表。',
        g.exposed ? 'l9' : 'l10',
        [C('明早见', '出发去码头', goto('morning'))],
        { nav: true },
      )
    case 'morning': {
      let code =
        g.seat === 'P'
          ? g.dad === 'no'
            ? 'j17'
            : g.dad === 'yes'
              ? 'j18'
              : 'j9'
          : g.seat === 'L'
            ? 't2 l11'
            : g.exposed
              ? 't1'
              : 'l7'
      return A(
        'SAT   05:40',
        g.seat === 'P' ? 'June 的车' : 'Tess 的车',
        g.seat === 'P'
          ? '你坐进副驾。杯架里有两杯热咖啡。'
          : g.seat === 'L'
            ? 'Leo 坐上了 June 的车。出发前，他敲了敲你的车窗。'
            : g.exposed
              ? '你和 Leo 并排坐在后面。谁都没说话。'
              : 'June 独自开走了。Leo 在你旁边坐下。',
        code,
        [C('到了码头', '看看谁来找你', goto('end'))],
        { nav: true, bg: 'road' },
      )
    }
    case 'end': {
      let a = g.exposed
        ? ['还欠一次道歉', 'Leo 只回了四个字。吃完再聊。', 'l10']
        : g.broken && !g.apology
          ? ['没说出口的那句', 'Leo 看了你的消息，没回。你本来可以提前告诉他。', 'l5']
          : g.leak
            ? ['各走各的', 'June 不想被人安排。Leo 到现在还不知道你说过什么。', 'j8']
            : g.seat === 'P'
              ? [
                  g.apology ? '迟到的坦白' : g.released ? '谁也没瞒着' : '五月那张名单',
                  g.apology
                    ? 'Leo 收下了你的道歉。靠岸时，June 把手机递给你看。'
                    : 'June 给你看了一张五月就写好的邀请名单。',
                  'j15',
                ]
              : g.dad
                ? ['多出来的那杯', '你没坐她的车。她还是记得你说过的每个细节。', 'j10']
                : ['早餐见', '你没有上她的车。她却单独发来一条语音。', 'j11']
      return A(
        'SAT   06:05',
        '码头 · 试玩结束',
        a[1],
        a[2],
        [C('换个决定', '回到关键对话', fork), C('重过这一晚', '重新开始', restart)],
        { nav: true, final: a[0], bg: 'road' },
      )
    }
  }
}
function board() {
  return game.seat === 'P'
    ? 'June 和你同车。Leo 会在车表上看到你的名字。'
    : game.seat === 'L'
      ? 'Leo 自己开了口。你跟 Tess 走。'
      : 'June 独自开车。你和 Leo 坐 Tess 的车。'
}
function lock(seat) {
  game.seat = game.leak ? 'S' : seat
  game.broken = game.promise && !game.released && game.seat === 'P'
  game.id = 'board'
}
function match(raw) {
  let s = raw
    .toLowerCase()
    .replaceAll('’', "'")
    .split(/actually|on second thought|改主意/)
    .pop()
    .trim()
  if (!s) return -1
  let option = (text) => frame.opts.findIndex((o) => o.text.startsWith(text))
  if (
    ['why', 'boxes', 'confirm'].includes(game.id) &&
    /ask you out|likes you|crush on you|喜欢你|想约你/.test(s) &&
    !/doesn.t|not |don.t/.test(s)
  )
    return option('Leo wants')
  if (['open', 'more'].includes(game.id) && /can.t|cannot|won.t|no\b|not|don.t|不/.test(s)) return 1
  if (game.id === 'confirm' && /no\b|nope|pier|meet|tess|alone|i can.t|i won.t|码头|不了/.test(s))
    return 2
  if (game.id === 'confirm' && /leo|him|instead|让他/.test(s)) return 1
  if (game.id === 'leo' && /told|告诉/.test(s)) return option('I told')
  if (game.id === 'dad' && /not|no\b|never|didn.t|did not|没有|不知道/.test(s)) return 0
  let a = frame.opts.map((x, i) => (x.pat?.test(s) ? i : -1)).filter((i) => i >= 0)
  return a.length === 1 ? a[0] : -1
}
