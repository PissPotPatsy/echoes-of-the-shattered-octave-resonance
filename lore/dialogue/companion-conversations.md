# Companion conversations

The full branching “Talk” conversations with Kaelen, Lyra, Sable, Vane and the calm Aegis. These are the constant tables in `companion-talk.js`, flattened to readable text. Choices in quotes are the player’s replies; the lines below each are the companion’s answer. Story-gated topics are marked.

| Companion | IDs | Panel / camp |
|---|---|---|
| Kaelen Vance, the Dissonant Blade | `kaelen_dw`, `kaelen_wg` | yes |
| Lyra Ashgrove, Cantor of Oakhaven | `lyra_dw`, `lyra_wg` | yes |
| Sable, Archivist of the Veil | `sable_dw`, `sable_wg` | yes |
| Captain Vane of the Drift-Kestrel | `vane_dw`, `vane_wg` | camp and road |
| The Aegis Sentinel | `aegis_dw`, `aegis_wg` | camp and road |

## Kaelen Vance, the Dissonant Blade

**6 conversation topics.**

### The arm

`k_arm` · bit 0 · available under default flags: yes

> He turns the glass hand over on his knee, palm up, the way you would show someone a tool that had stopped being yours. "Ask. Everybody wants to. Nobody does."
- **"Does it hurt?"**
  > "Not any more. The pain went first, and the glass came in behind it, like a tide over flat sand."
  > "It drinks what it breaks. Every Legionnaire, every hound: the ring gets fuller. I know the price of every fight before I take it. I take it anyway." He closes the hand. "That is not courage. That is arithmetic with the sign wrong."
    - **"Then let me take the front."**
      > "No." Quickly. Then slower: "No. Thank you. You will take your share and I will take mine, and neither of us will say whose was heavier."
    - **"Stop fighting, then."**
      > A short, dry breath, almost a laugh. "I did that sum too. If I stop, somebody else pays in a different coin. I would rather it were mine."
    - **"Does Lyra know the number?"**
      > "She has never asked. That is a kind of knowing, and a kind of mercy, and I have not earned either."
- **"How far has it climbed?"**
  > "Four fingers from the shoulder, when I last measured. I measure in fingers. It is the one unit the arm cannot argue with."
  *(returns to an earlier branch)*
- **Say nothing. Wait.**
  > He looks at you, and then at the glass. "Good. Most people fill the gap."
  *(returns to an earlier branch)*

### The Foundry

`k_foundry` · bit 1 · available under default flags: no / story-gated

> "Four-twelve. The Foundry floor, the morning of the Fracture. I had my sleeve rolled and my hand flat on the glass. 'Hold,' I said, to the room. The room held. That was the trouble."
- **"What happened?"**
  > "The needle climbed. Everything in the hall leaned one way, the way grass leans before rain. Then the light turned, and the arm stopped being something I could describe."
  > "I keep a list now, on a beam, in chalk. The Synod kept lists too. It is the same list. I just pay it down in smaller coin, one name a day, and I do not get to stop."
    - **"Let me carry some of it."**
      > "It does not come in pieces." After a while, not looking at you: "Stay near anyway."
    - **"Read me one name."**
      > "Not tonight." He taps two fingers against his knee, once. "Ask me when I can say the first one without stopping."
- **"You could not have known."**
  > "I could have. I was the one man in the building paid to." He says it without heat, like a load figure.
  *(returns to an earlier branch)*
- **"Was any of it worth it?"**
  > The silence is long enough to count in. "Ask me when the number is on the right side of the page."
  *(returns to an earlier branch)*

### Why the Synod

`k_synod` · bit 2 · available under default flags: no / story-gated

> "You want to know why an engineer takes the Synod's money. It paid. The Conservatory paid, the Consortium paid more, and it looked like fixing things: a bore here, a table there, a town fed. I was seventeen and I could make a wrong note come right."
- **"You believed it."**
  > "I believed the table. Tables don't lie. It's the people who hold them upside down."
  > "My father sold the Root to keep the town fed. I told myself I was doing the same sum, only bigger and better. It is the same sum. It is always the same sum."
    - **"What would you do with it now?"**
      > "Nothing clean. Break the right thing, slowly, and stay to hear it go."
    - **"Your father fed a town."**
      > "He did. Keep saying it to me until it stops sounding like an excuse."
- **"You knew."**
  > "Some of it. By line ninety-four I knew enough to look away, and I looked away. That is the part I earned."
  *(returns to an earlier branch)*
- **"It paid. Fair enough."**
  > A short sound in his throat. "Don't let me off. I would only know."
  *(returns to an earlier branch)*

### Lyra

`k_lyra` · bit 3 · available under default flags: no / story-gated

> "She taught me the Root note when we were nine. I hum it when the arm is bad. She knows, and has never said so, and that is her kindness, and I am wasting it."
- **"She would want to hear it from you."**
  > "That is what frightens me. That she would."
- **"Then tell her. All of it."**
  > "Soon. I have the words. What I do not have yet is the nerve to say them aloud, where they stop being a record and start being mine."
- **"You could just hum at each other."**
  > The corner of his mouth moves. "We have. For years. It is a poor way to say anything."

### What he hears

`k_listen` · bit 4 · available under default flags: no / story-gated

> "I put the glass to a thing and it tells me what it keeps. A bell keeps its last stroke. A wall keeps whoever leaned on it. Out here?" He tilts his head. "The woods. They are very loud."
- **"What does the Root keep?"**
  > "A lullaby, and the loss of the tune, over and over. I laid my hand on it once. It turned toward me. It is tired, and it does not know how to ask."
- **"Can you hear me?"**
  > He closes his eyes. "A low, steady note, a little sharp when you are lying. Don't take that as an accusation. Everyone is a little sharp."
- **"Does it ever go quiet?"**
  > "Once. There was a hound's bed twenty paces from my door, and I stood in it before I fetched the barrow. No sound carries in one for a day. For about a minute the glass was quiet. Then I thought about what had been lying there, and I went and fetched the barrow."

### About you

`k_you` · bit 5 · available under default flags: no / story-gated

> "Nobody came to the hut in seven years who did not want something broken, or someone forgiven. You came and asked how to stop a thing. I have been trying to work out what that makes you."
- **"Someone who needed an engineer."**
  > "That is a better answer than I deserve. I will take it."
- **"Someone who stayed."**
  > "Yes." Only that. He looks at the fire for a long time. "Yes. That."
- **"Don't decide. Walk with me."**
  > "Walking is the one thing I am certain I can still do."

## Lyra Ashgrove, Cantor of Oakhaven

**6 conversation topics.**

### The reeds

`l_reeds` · bit 8 · available under default flags: no / story-gated

> Father set me the long cane first, the one that sounds the root. I blew across it until the note stopped being a noise and became a place.
- **"Tell me about the First Reed."**
  > Every child gets one over the door, tuned before they can lift their head. I tuned ours standing on a chair, with my tongue between my teeth.
  > A cut reed dies in a day. It holds any pitch you ask, and by the next dusk it is a stick. That is why we cut them fresh. That is why we love them.
    - **"A day is long enough."**
      > Yes. A day is exactly long enough for the thing you meant to say.
    - **"That sounds like waste."**
      > It is the opposite. Waste is a reed nobody cut.
- **"Can you still play one?"**
  > Badly. It sulks. A reed knows when you have lost something.
  *(returns to an earlier branch)*
- **"I never had the ear."**
  > Nobody has the ear. They have the patience. Listen anyway.
  *(returns to an earlier branch)*

### Tobin

`l_tobin` · bit 9 · available under default flags: no / story-gated

> He called me lark. I told him once, when I was twelve, that a martyr is just a musician who gave up before the coda, and he laughed and wrote it down. Then a child at the Pellow farm went still, and he raised his voice above the Narrow to call her back, and she lived.
- **"I'm sorry."**
  > Don't be sorry. Be accurate. He called a child home and she came. Write that down first.
  > If you ever hear a man in the dark call "lark," it is not him. Promise me you will not answer.
    - **"I promise."**
      > Thank you. That is a kindness I can use.
    - **"I'd answer. To see what it does."**
      > Then do it with me beside you. I won't be left holding your silence.
- **"Was it worth it?"**
  > The child is alive. I do the sum every night. The answer changes. She is alive in every one.
  *(returns to an earlier branch)*
- **"Do you want the blade back?"**
  > Not yet. Too heavy for a first fifth. I told him that once, and I was right then too.
  *(returns to an earlier branch)*
- **"What wears his voice?"**
  *Lyra is quiet for a long moment.*
  > A thing that practised him. I will not give it the dignity of a name until it gives him back.
  *(returns to an earlier branch)*

### The Rite

`l_rite` · bit 10 · available under default flags: no / story-gated

> They would have put a collar on my throat and a wire through my voice. I sang the falling fifth against the bore instead, and the bore broke. So did something in me. Nobody told me the singing was a loan.
- **"You chose it."**
  > I did. We choose, and then we pay, and the paying is always later and always larger. That's not a complaint. It's tuning.
- **"Does it hurt now?"**
  > Only when someone else sings well. That is not the voice. That is envy.
- **"I'd have sung it for you."**
  > You'd have sung it flat. Thank you. Truly.

### The Hedge

`l_hedge` · bit 11 · available under default flags: no / story-gated

> I kept my hand on the wool the night we planted it. It's listening, I said. Father said it was packed wool. I said, I know.
- **"Was the Hedge a mistake?"**
  > It was the only plan anyone offered. A candle is safe in a jar. A candle in a jar is also no use to the room.
- **"Something answered me from it."**
  > Then you've met it. It tried my father's fifth on me first. I won't ask what it said in yours.
- **"I kept quiet inside it."**
  > Good. Quiet is the Hedge's native tongue. You speak it better than most of us.
- **"I listened to it."**
  > Everyone does. It listens back. That is the whole of its charm.
- **"Do you miss being inside?"**
  > Not the walls. Being allowed to be loud and still found. Out here you are either quiet or found.

### What she would sing

`l_sing` · bit 12 · available under default flags: no / story-gated

*She touches her throat.*
> Now? With this? The Root, under my breath, for Kaelen's arm. Then something rude, for me.
- **"What's the rude one?"**
  > The Miller's Daughter, both verses. Father sang it for Tam. It is not a hymn. It is true.
- **"It's a good voice."**
  > It's a ruin, and it's mine. Don't lie to me with kindness. Lie to me with beer.
- **"Sing it now."**
  *She does, low and rough: three bars of something a Cantor should not know.*
  > There. Don't tell the Church.

### About you

`l_you` · bit 13 · available under default flags: no / story-gated

> I taught children for years. I know what it looks like when someone pretends to be steady so the others can be. It's a skill, and it costs. Who do you sing to, when it's your turn?
- **"No one. There hasn't been time."**
  > Then borrow mine. Humming is free. No one has ever been charged for it.
- **"I'm fine."**
  *Lyra looks at you the way she looks at a reed she suspects of lying.*
  > Of course you are.
- **"You. When you're ready to listen."**
  > Then we are waiting for the same thing. That's a start. That's a whole interval.

## Sable, Archivist of the Veil

**5 conversation topics.**

### The Bound Ledger

`s_ledger` · bit 16 · available under default flags: no / story-gated

> "Entry: the Bound Ledger keeps a name only at a price, weight for weight. I carry it open so that I never forget it is a debt."
- **"What have you paid so far?"**
  > "Entry: nothing yet. I have three things, and I recite them every night, so that I know which one goes."
- **"Is it worth it?"**
  > "Entry: the question is asked. The answer is a weight, not a sentence. It is worth it to the one it is spent on. It is not worth it to the one who spends."
- **"Let me carry it a while."**
  > She considers it with the whole of her face. "No. But you may hold the lantern. That is a trust."

### The Veil

`s_veil` · bit 17 · available under default flags: no / story-gated

> "Entry: the Veil records the death of civilisations. We do not hold it back. We do not hurry it. We write what was said, and by whom, and on which day."
- **"And you never stepped in?"**
  > "Entry: the question I asked in the Cloister doorway. I counted eleven in. I did not count them out. I am still writing the second column."
- **"Why leave the Veil?"**
  > "Entry: a list is not a cure. I said it so often it became a vow. Then a stranger came to the mist with a question, and I found I had stopped believing the second half."
- **"Someone has to remember."**
  > "Yes. And someone has to forgive the remembering. I am not sure the Veil trained for that."

### The schedule

`s_schedule` · bit 18 · available under default flags: no / story-gated

> "Entry: I did not merely sign the Catalogue. I designed the harvest schedule, and I made it efficient. I wrote 'in white' on the Stage Nine form, so the Cantor would not be mistaken for staff. I was proud of the handwriting."
- **"You can't undo that."**
  > "No. I can only read it back, one name at a time. It is slower. It is the one direction left."
- **"You couldn't have known."**
  > "Entry: I knew the number. I knew the column. Not knowing is a luxury of the people who did not draft the form."
- **"Quist kept your desk."**
  > Her pen stops. "Entry: he said that. He would. He poured the second cup." She does not write the next line.
- **"What would you write now?"**
  > "Not 'in white.' Anything but that."

### The boy in the Cloister

`s_boy` · bit 19 · available under default flags: no / story-gated

> "Entry: WG-forty-one thousand and five. A boy of the Cloister choir. A girl in a red cloak would not let go of him at intake, and my hand shook, and I made his surname illegible. The shaking is all the Office has of him now."
- **"You'll find his name."**
  > "The Organum, third floor, the Hall of Carriage. I know the cabinet. I know the clerk's handwriting."
- **"Why did your hand shake?"**
  > "Because the girl would not let go. That is the whole reason. I have no better one, and I have looked."
- **"Does it understand you?"**
  > "It gave me the cloak. Entry: whether it understood me is a question for the cloak."
- **"Does it understand you?"**
  > "Entry: it knows the alto line. I do not know what else it knows. I have not asked. I record that I have not asked."

### About you

`s_you` · bit 20 · available under default flags: no / story-gated

> "Entry: the stranger. I have a page for you and it is not full. I do not know what to put in the column marked 'reason.'"
- **"Write that I stayed."**
  > She writes it. You hear the nib. "Entry: the stranger stayed. Reason: unrecorded. I will let it stand."
- **"Read me what you have so far."**
  > She turns the page toward her chest, gently, as if it might wake. "Not yet. Ask me again."
- **"Leave the column blank."**
  > "That is the kindest instruction I have ever been given. It is also, technically, an omission." The corner of her mouth moves. "I will allow it."

## Captain Vane of the Drift-Kestrel

**4 conversation topics.**

### The Kestrel

`v_kestrel` · bit 22 · available under default flags: no / story-gated

> "She's on her side in a wood with a hole in her you could post a sheep through, and I have never loved her more. Don't tell Tobiah. He thinks she's his."
- **"Will she fly again?"**
  > "Forty-mile hops, if the silk holds. Up, down, cool the tank, up. Stepping-stones, if the stones were on fire."
- **"Why this ship?"**
  > "Bought with money I'd rather not discuss, from people I'd rather not name. She was the only thing for sale that didn't ask what I was running from."
- **"You love a ship more than people."**
  > "Ha. A ship has never once asked me to feel anything. Mags would hit you for that." He grins. "Then she'd agree."

### The crates

`v_crates` · bit 23 · available under default flags: no / story-gated

> "One thousand three hundred and forty-two. I know the number now. I didn't want to. I carried crates for two years, twelve to a run, and never asked what was in them. It's a skill. I was very good at it."
- **"You didn't know."**
  > "Don't. I knew the way you know a stair is missing in the dark. By not putting my weight on it."
- **"You're asking now."**
  > "Loudly. I'm told it counts. Mags says it counts."
- **"Say Annet's name."**
  > "Annet Sowerby. Six." He says it like a man setting a cup down very carefully. "She asked the Carder boy his name through the side of a crate."

### The cutter's hold

`v_cutter` · bit 24 · available under default flags: no / story-gated

> "A courier-cutter. Couldn't carry a cat. She never needed to see us; she had our hold on the horn the whole way. Four hundred and thirty-two people talking in their sleep. We're a bell, and I've been ringing it for two years." He jerks his chin east. "Her own hold murmurs too. Smaller."
- **"What should we do with them?"**
  > "Open them where nothing else is listening. Or don't. I won't tell you which. I've been wrong about doors before."
- **"It's done now."**
  > "It's done. I counted the quiet after. It's a different sort of count."
- **"Smaller?"**
  > "A dozen bottles. Seized; the Office takes them off the Rust Coast boats. One of them was singing when she went into the willows. I didn't know the tune. I hum it when I'm not watching myself."
- **"Don't hum it."**
  > "Ha. Sap and splinters, you sound like the Cantor." He hums it anyway, one bar, and stops.

### Lifting off

`v_lift` · bit 25 · available under default flags: no / story-gated

> "She'll lift when you say. I won't lift without the Cantor. I've done that sum before, and I didn't like the answer."
- **"We'll all go together."**
  > "That's the only sum I'll sign."
- **"And if I said now?"**
  > "Then I'd say what I'd say to anyone who tried me. Not yet, and not without her." He is not smiling.
- **"You put the axe down at the fire."**
  > "I did." He turns the blade over. "Don't make it a thing. It's already a thing. That's why I put it down."
- **"Where would you go, after?"**
  > "Somewhere with a horizon and no paperwork. Mags says that's called dying. I say it's called Port Cantabile."

## The Aegis Sentinel

**2 conversation topics.**

### The singers

`a_singers` · bit 27 · available under default flags: no / story-gated

> It turns its bronze head toward you. DEFEND. THE. SINGERS. Underneath the words, very softly, a chord: the alto line, held.
- **"The singers are safe."**
  > It chimes a long rising third, and holds it until you stop speaking.
- **"Who taught you the alto line?"**
  > A pause the width of a breath. Then one low fifth, and a high, shy note, a little flat on the turn. It is not a name. It is how a boy says one.
- **"Rest."**
  > It does not kneel. It chimes the root, once, and faces the dark, and you understand that it has been told something it means to keep.

### The red cloak

`a_cloak` · bit 28 · available under default flags: no / story-gated

> It stands with its hands empty, which you have not seen before. It chimes a chord that resolves, for what may be the first time in three years, upward.
- **"Sable keeps her promises."**
  > DEFEND THE SINGERS, it says, as if in reply, and then a warm, dropped chord, like a cloak settling over a shoulder.
- **"You are allowed to stop."**
  > It looks at its hands. It does not put anything down. It chimes the alto line once, to the empty air, and lets it end on the right note.

## Panel text and unlocks

| Key | Text |
|---|---|
| `intro` | {'kaelen': 'Kaelen looks up from the glass hand.', 'lyra': 'Lyra lays down the slate, and her whole attention with it.', 'sable': 'Sable closes the Bound Ledger over one finger.', 'vane': 'Vane puts the axe down within reach, and rubs his face.', 'aegis': 'The Aegis turns its bronze head. The plates shiver, and chime.'} |
| `nothing` | There is nothing more to say, for now. Come back when more has happened. |
| `slate` | She writes on her slate and turns it to you: |
| `ruined` | she says, in her own ruined voice. |
| `better` | {'kaelen': 'Kaelen thinks the better of you.', 'lyra': 'Lyra thinks the better of you.', 'sable': 'Sable thinks the better of you.'} |
| `less` | {'kaelen': 'Kaelen thinks less of you.', 'lyra': 'Lyra thinks less of you.', 'sable': 'Sable thinks less of you.'} |
| `remember` | This will come up again. |
| `approves` | something you said |
| `open` | Talk |
| `openDots` | Talk... |
| `openMenu` | "Can we talk?" |
| `notNow` | Not while danger is near. |
| `heard` | Said |
| `back` | Back |
| `leave` | Goodbye |
| `go` | Go on |
| `menuLabel` | Talk to your companion |

| Unlock | Title / line |
|---|---|
| `kaelen:title` | title: *Load-Bearing* |
| `kaelen:rest` | (line or rest-fire unlock) |
| `kaelen:chat` | (line or rest-fire unlock) |
| `lyra:title` | title: *Beside the Reed* |
| `lyra:rest` | (line or rest-fire unlock) |
| `lyra:chat` | (line or rest-fire unlock) |
| `sable:title` | title: *Entered in the Ledger* |
| `sable:chat` | (line or rest-fire unlock) |
| `vane:journal` | logbook: Vane put the axe down at the fire and said not to make it a thing. I did not. |
