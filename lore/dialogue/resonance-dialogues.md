# Resonance conversations

The complete dialogue trees used by the standalone Resonance app: 14 speaking NPCs, every node and every choice. Effects and flag changes are omitted here but preserved in [`resonance-content.json`](../data/resonance-content.json); the source file remains the executable record.

## Lyra Ashgrove

`lyra` · Cantor of Oakhaven · zone `oakhaven`

### `first`

> You came. Close the door — the latch sticks, it always sticks. Sit where the lamp can see you.
>
> I have a thing to ask that I should not ask anyone. The Consortium has set a Rite for Hearthday. Nine days. Stage Nine of a method called the Vance Sequence, and it wants a Cantor to hold the note at the casing. I am the local source.

**Choices:**

- **What happens at the Rite?** *(lore)* → `rite`
- **Why me?** *(lore)* → `why`
- **I will do it. What must I do?** *(quest)* → `ask`
- **You should find someone else.** *(lore)* → `refuse`

### `rite`

> A four-hour unison hold at 174. A collar at my throat and a wire through my voice, and the Root will sleep for them, and then they will drink it.
>
> They did the same at the Dawning Spire in 412. The Light heard its own note held for it, and it asked a question, and it let go. Forty singers. Three hundred days. I have read the accounts. No one who was there calls it a triumph.

**Choices:**

- **And the Cantor — you — are the fuse?** *(lore)* → `fuse`
- **Then we break the Rite.** *(quest)* → `ask`

### `fuse`

> The margin of Revision Seven says: *on failure of the hold, slippage is to be absorbed by the source.* The source is the Cantor. It is a polite word for a wick.
>
> I would rather not be a martyr. A martyr is just a musician who gave up before the coda.

**Choices:**

- **Then we break the bore instead.** *(quest)* → `ask`
- **I need to think.**

### `why`

> Because you walked in from outside the Hedge, and you are still asking questions instead of making a bargain. Everyone inside this town has something to lose that the Consortium can name.
>
> You have a voice. That is the whole of it. Good voices are scarce in the Reach, and the ones that are left have learned to keep quiet.

**Choices:**

- **All right. Tell me what to do.** *(quest)* → `ask`
- **Not yet.**

### `refuse`

> I could. There is a boy at the mill who has begun to put out roots, and a surgeon who is tired, and a Governor who sold us the hole we are standing in. Any of them would go if I asked, and every one of them would be dead before Hearthday.
>
> I am not asking for courage. I am asking for legs.

**Choices:**

- **Then I will go.** *(quest)* → `ask`
- **I am sorry.**

### `ask`

> Kaelen Vance wrote the method. He lives outside the Hedge, north past the hound-beds, in a charcoal-burner's hut. The hounds do not touch him. People say that tells you something.
>
> Harrow will open the gate on my word. Take these — glass shot, and a tonic of Bettany's. Go quietly, and do not sing beyond the Hedge, whatever you hear. Not even if it sounds like me.

**Choices:**

- **I will bring him back.** *(quest)* → `setout`
- **What did he do?** *(lore)* → `kaelenstory`

### `kaelenstory`

> He was my shadow when we were children. He left at seventeen for the Conservatory of Bores, and came back with an arm of glass and no words.
>
> He calibrated the bore at the Dawning Spire. Forty singers held the note, and he was the hand at the wire. He has decided he does not deserve the inside of the Hedge. I have decided that is a child's arithmetic, but he is very good at arithmetic.

**Choices:**

- **I will bring him back.** *(quest)* → `setout`

### `setout`

> I will walk as far as the gate with you. Past it, I am only a voice someone wants on a wire.
>
> One thing. If you meet a woman in the mist east of his hut — pale, writing in a book by a lamp — do not tell the proctors. The Office has been asking at the gate for a woman with a ledger. Whatever she has, they want it back badly.

### `again`

> The gate is north. Harrow has it, and he is expecting you. I will keep the lamp lit.

**Choices:**

- **Tell me about the Rite again.** *(lore)* → `rite`
- **What is beyond the Hedge?** *(lore)* → `beyond`
- **I will come back.**

### `beyond`

> The Long Common, then the quarry road, then Greenroot Wood if you walk far enough. Hound-beds in the hollows. A drover's halt at the Three Pines. And east of all of it, an arch of lilac marble that should not be standing, and beyond that the drowned capital.
>
> The Reach is bigger than the Hedge. That is the trouble with walls.

**Choices:**

- **And the grey stones?** *(lore)* → `wethers`
- **I will come back.**

### `wethers`

> The Grey Wethers. A flock of stones lying in the grass like sheep lying down. Every one gives a note when knocked. In a high wind the whole flock sounds by itself, and the drovers say that is the country remembering a road.
>
> There is an old call cut on the gate-stone. Three, one, five, two, four. Do not ask me what it means. I only sing it.

**Choices:**

- **I will remember it.**

### `coil_waiting`

> You have not gone to the quarry yet. Kaelen will not come in from the cold for a promise.
>
> The headframe stands west of his hut, over a green-lit shaft. Depot Three is inside. Whatever walks there used to be somebody, and it will murmur about a blue jug. Do not listen long.

**Choices:**

- **What is the coil?** *(lore)* → `coilstory`
- **I am going now.**

### `coilstory`

> A reverse-phase coil throws the bit a quarter-tone wrong. The bore does not break; it corrects itself into a note it cannot hold, and snaps.
>
> Kaelen builds things that break from the inside. It is the only way he knows to be useful.

**Choices:**

- **I am going now.**

### `coil_return`

> You have it. I can hear it from here — the coil sings against the lamp.
>
> Take it to him. He will give you the pass, and then it is Hearthday, and I will be in white, and the town will hum under the Pure Note where they cannot punish it. When the lock throws, I will sing the falling fifth. You will need to be at the casing with him.

**Choices:**

- **I will be there.**

### `hearthday`

> Go down by the shaft. The pass opens it. Kaelen will be at the casing with the needle, and his hands will be shaking, and that is all right.
>
> Seat the coil. Then run. If you hear me singing, keep going.

**Choices:**

- **What if I can save you instead?** *(lore)* → `save`
- **I will see you after.**

### `save`

> Then you will have to be very quick and very loud, and I will have to trust you.
>
> I have spent my whole life keeping my voice inside the Narrow. It would be a strange thing to spend it all at once.

**Choices:**

- **I will come back for you.**

### `after`

> The bore is quiet. The lamps are still lit. Whatever we chose, the Reach will have to live in it.
>
> Thank you for coming through the door.

**Choices:**

- **What happens now?** → `epilogue`
- **Rest. I will keep watch.**

### `epilogue`

> Now we eat, and mend the roof, and teach the children the Narrow again. There is no grand ending to a town. There is only the next morning, and whether the bread rises.
>
> Go on. The light is good.

---

## Old Harrow

`harrow` · Gate-warden · zone `oakhaven`

### `first`

> Keep your voice down, friend, and welcome to what's left of Oakhaven. Gate's shut after dusk. It is not to keep you in.
>
> You want the Cantor. Cooper's Row, south side of the square, the house with the green door. Go on. And keep it low.

**Choices:**

- **What is on the other side of the gate?** *(lore)* → `otherside`
- **I will find her.**

### `otherside`

> The Long Common, and past it the quarry and the Greenroot road. Hound-beds in the hollows. Something that whistles the falling fifth at the dead hour and gets it exactly right, which nobody taught it.
>
> Eleven years I've kept a gate in this town. I do not open it after dark for anything with a voice I do not know.

**Choices:**

- **I will find the Cantor.**

### `ask`

> Lyra's word, is it. Then it is on her head.
>
> Go through, go quick, go quiet. His hut is north, past the hound-bed. You will smell the charcoal before you see it. Do not sing out there, and do not answer anything that sounds like him. The Hedge has been practising.

**Choices:**

- **Open it.** *(quest)* → `opened`
- **What is the hound-bed?** *(lore)* → `houndbed`

### `houndbed`

> A hollow in the common where the pack lies up. Walk the road and keep to the stones. If they come, do not run in a straight line, and do not stop to count them.

**Choices:**

- **Open the gate.** *(quest)* → `opened`

### `opened`

> There. The latch is stiff, and the third bar sticks, and if you are not back by the dead hour I will bar it anyway.
>
> Go on. And friend — if the Hedge says your name, it is not your name. It is only the shape of it.

### `open`

> Gate's open, and the town is quieter than it should be. That is the Rite coming. You can hear the censers on the road if you stand still.

**Choices:**

- **Anything on the road?** *(lore)* → `roads`
- **I will be back before the dead hour.**

### `roads`

> An Office column walked the quarry road at noon, taking names. Hounds on the common after dark. The raft-hands have a fire on the Stride; they will share it.
>
> And there is a light in the trees east of the engineer's hut. A woman with a book. The proctors have been asking after her twice today.

**Choices:**

- **I will look.**

---

## Kaelen Vance

`kaelen` · The Dissonant Blade · zone `reach`

### `first`

> Mind the bed, twenty paces off the door. No sound carries over it for a day. Say what you came to say.
>
> She sent you. Of course she did. The hounds let you past, which means you came quietly. Good.

**Choices:**

- **Lyra needs you to break the Rite.** *(quest)* → `ask`
- **What happened at the Dawning Spire?** *(lore)* → `spire`
- **That arm.** *(lore)* → `arm`

### `spire`

> Revision Seven. My method, improved in an Arbiterium hand. Stage Nine is a four-hour hold at 174 with a collar and a wire.
>
> They did it at the Spire with forty singers for three hundred days. On the last morning the Light heard its own note held for it, and it asked a question, and it let go. I was there. I failed to stabilize it. That is the lie I tell. The truth is that I heard the question and I did not answer.

**Choices:**

- **What was the question?** *(lore)* → `question`
- **Then help me break the Rite.** *(quest)* → `ask`

### `question`

> It was not in words. It was a note held too long in a room with no one to hand it to.
>
> I have spent seven years deciding what it meant. I have not finished. I do know that the answer is not a collar and a wire.

**Choices:**

- **Then help me break the Rite.** *(quest)* → `ask`

### `arm`

> It drinks what it breaks. Every Legionnaire I put down, the ring gets fuller and the tideline climbs. Three fingers from the shoulder this morning. When it reaches the heart they call it Heartglass, and you become a humming statue, alive and aware.
>
> People ask if it hurts. It does not. That is the part I would like them to stop asking about.

**Choices:**

- **How do we break the bore?** *(quest)* → `ask`
- **I am sorry.** *(lore)* → `sorry`

### `sorry`

> Don't be. I am an engineer; I know a bad load path when I draw one. If I carry all of it, no one else has to. It sounds noble. It is arithmetic.

**Choices:**

- **Then let me carry some of it.** *(quest)* → `ask`

### `ask`

> The bore has a lock at the casing. Seat a reverse-phase coil in it and the bit goes a quarter-tone wrong and snaps itself.
>
> There is a coil in Depot Three at the quarry, in the engineers' stores, behind a Legionnaire that walked me across town last week. Bring it to me. And bring Tobiah Marsh's charts if you find them; a boy on the night shift keeps the only honest copy of my method.
>
> Go in at the headframe. Do not sing. Do not answer anything that sounds like me.

**Choices:**

- **I will go.** *(quest)* → `go`
- **Why not come yourself?** *(lore)* → `why`

### `why`

> Because the Factor watched me at Depot Three, and I would rather she had nothing to find. Because the pass is in her hand, not mine. And because if I stand at that casing before Hearthday I will do the brave, stupid thing early, and the wire will be empty when it matters.
>
> You are better at being seen than I am.

**Choices:**

- **I will go.** *(quest)* → `go`

### `go`

> Take the road west. The headframe is a timber tower over a green-lit shaft; you cannot miss it. Depot Three is through the pump-hall.
>
> And take this. It is not a weapon. It is a way of listening. When the Legionnaire in there murmurs about a blue jug, it is not remembering. It is practising.

**Choices:**

- **I will bring it back.**

### `waiting`

> Depot Three. The headframe, west. The Legionnaire walks when it hears boots.
>
> If the coil is not there, come back and tell me, and we will think of something worse.

**Choices:**

- **Tell me about the Root.** *(lore)* → `root`
- **I am going.**

### `root`

> I laid my hand on it once. The humming stopped, and something turned toward me. It is tired. It has been holding a lullaby for ten thousand years and it keeps losing the tune.
>
> The Consortium calls that a resource. The Church calls it a god. I call it a very old thing in a very small room, and we are the ones who put the collar on it.

**Choices:**

- **I will go to the quarry.**

### `coil`

> You got it out past the bell. Good. Keep the coil; it goes down in your bag, not mine. Nobody searches the supervising engineer's toolbag, they say, but the Factor watched me at Depot Three, and I would rather she had nothing to find.
>
> Here. The Consortium's pass. It opens the shaft from the quarry to the Root-vault.

**Choices:**

- **I have the charts too.** *(lore)* → `charts`
- **What happens on Hearthday?** *(quest)* → `plan`

### `charts`

> Revision Seven, with the margin. *On failure of the hold, slippage is to be absorbed by the source.*
>
> You understand what that means? She is not the steadying hand. She is the fuse. The Consortium has been very careful to call it a procedure.
>
> Keep them. If I keep them I will read them again, and I have read them enough.

**Choices:**

- **What happens on Hearthday?** *(quest)* → `plan`

### `plan`

> On Hearthday, when the Church is holding its note, go down and seat it in the lock while they are all looking at Lyra. I will be the hand at the wire.
>
> She will sing the falling fifth against the bore. If it holds, the bit snaps and the Rite has nothing to drink. If it does not — run. Do not come back for me.

**Choices:**

- **I am not leaving either of you.** *(lore)* → `promise`
- **I will be there.** *(quest)* → `done`

### `promise`

> That is a good promise to make in a warm room.
>
> Make it again at the casing, when the glass is loud, and I will believe you.

**Choices:**

- **I will be there.** *(quest)* → `done`

### `done`

> Hearthday, then. The pass opens the shaft. I will be at the casing with the needle, and my hands will be shaking, and that is all right.
>
> Seat the coil. Then run.

### `pass`

> Hearthday. Go down by the shaft; the pass opens it. I will be at the casing.
>
> If you hear Lyra singing, keep going. If you hear me, do not answer.

**Choices:**

- **What will you do with the wire?** *(lore)* → `wire`
- **I will see you at the casing.**

### `wire`

> I will hold the note steady while she turns it. That is all. A hand at a wire, the way I was taught.
>
> The last time I did it, forty people were singing. This time it will be two. I find I prefer the smaller number.

**Choices:**

- **I will see you there.**

### `after`

> The bore is quiet. You did that.
>
> I do not know what to do with a morning that has no wire in it. I suppose I will learn, the way anyone learns a new instrument.

**Choices:**

- **Lyra is asking for you.** → `lyra_after`
- **Rest. I will keep watch.**

### `lyra_after`

> Then I will go in. Through the gate, in daylight, like a person.
>
> Eleven years I have been outside that Hedge. It is a longer walk than it looks.

---

## Hetty Bram

`hetty` · The Boar & Dulcimer · zone `oakhaven`

### `first`

> Sit anywhere that isn't broken. Small beer or smaller. We do not sing in here, not since Davin.
>
> You look like you have a steady head. I have a favour, and it is a stupid one, and I would rather ask a stranger than a neighbour.

**Choices:**

- **What favour?** *(quest)* → `ask`
- **Who was Davin?** *(lore)* → `davin`
- **Just a beer.** → `beer`

### `davin`

> Davin Hale. Sang his mother's harvest song here on a Driftday, loud enough to make the rafters ring. The hounds sang it back, all the lines, even the fourth.
>
> That was the last anyone saw of him. His mother is on the lane behind the tannery. She is rooted now. She cannot come for the boots.

**Choices:**

- **What is the favour?** *(quest)* → `ask`
- **I will ask after her.**

### `beer`

> A copper. And listen — if you are going up the mast-ladder tonight, go before the dead hour. The corsair's crates are louder after dark.

**Choices:**

- **What crates?** *(quest)* → `ask`

### `ask`

> Go up the mast-ladder to the corsair's ship and listen at the crates in her hold. Tell me I am an old woman hearing things. Please tell me that.

**Choices:**

- **I will listen.** *(quest)* → `take`
- **Why not ask Vane yourself?** *(lore)* → `vane`

### `vane`

> Because he drinks in that corner and laughs too loud at nothing, and when I look at him I see a man who has been very carefully not asking a question for two years.
>
> I am an innkeeper. I know what a man is not saying.

**Choices:**

- **I will listen.** *(quest)* → `take`

### `take`

> The mooring mast is at the east end of the town, past the mill. Up the ladder, hatch on the port side. If the hatch is shut, knock twice and say you are from me.
>
> Do not open a crate. Just listen.

### `waiting`

> The mast is east, past the mill. Hatch on the port side. Two knocks.

**Choices:**

- **I am going now.**

### `heard`

> You heard them. Names. Children's names. Gods.
>
> Here. Twenty sovereigns, and it isn't for the listening, it's for the forgetting. Go and talk to the corsair. Make him hear them too. I have held my tongue for two years and I am done holding it.

**Choices:**

- **I will make him hear it.** *(quest)*

### `done`

> So he will not deliver. Good. Let him be frightened in company.
>
> Sit down. The first one's on the house, and if anyone asks, I never said a word.

**Choices:**

- **What will happen on Hearthday?** *(lore)* → `hearthday`
- **Thank you, Hetty.**

### `hearthday`

> The Church walks Lyra down in white, and the town hums under the Pure Note where they cannot punish it, and the Consortium takes the Root, and we all have bread for a year and something else for longer.
>
> That is what they say. I have run this inn through three bad winters. Bread is not the only thing a town needs.

**Choices:**

- **I will do what I can.**

---

## Anselm Rooke

`rooke` · Surgeon-Grafter · zone `oakhaven`

### `first`

> I have cut more limbs than any butcher in the Reach and done every one with care. Sit. I will not chalk your door today.
>
> The sap-mark means past cutting. Now it also means the Inquisitor's list. Keep that to yourself.

**Choices:**

- **You have a favour to ask.** *(quest)* → `boots`
- **What is the sap-sickness?** *(lore)* → `sap`
- **Tell me about the Grafters.** *(lore)* → `grafters`

### `sap`

> The burl-sick put out roots. Warmth first, then the name, then the outline. I have cut four this year and every one asked me to wait until morning.
>
> I do not know what it wants. I know it is not cruel. That is the part that keeps me awake.

**Choices:**

- **And the Inquisitor?** *(lore)* → `grafters`
- **You have a favour to ask.** *(quest)* → `boots`

### `grafters`

> The Synod sends the saws. I hold them. Somebody has to hold them who will stop when the patient asks.
>
> The Inquisitor has asked for my list of sap-marks. I have been slow to find it. If he gets it, every door on that list gets a knock at the same hour, and not all of them are sick.

**Choices:**

- **I could take the list.** *(quest)* → `list`
- **You have a favour to ask.** *(quest)* → `boots`

### `list`

> Could you. Then it is out of my hands, and I can be a surgeon again instead of a clerk.
>
> Burn it, or give it to the Inquisitor, or lose it in the Flume. I will not ask which. I will only ask that you decide before Hearthday.

**Choices:**

- **I will take it.** *(quest)*
- **Not yet.** *(quest)* → `boots`

### `boots`

> These were Davin Hale's boots. His mother is rooted into her chair on the lane behind the tannery and cannot come for them. Take them to her. Do not sing. She may ask you to. Do not.

**Choices:**

- **I will take them to her.** *(quest)* → `take`
- **Why not go yourself?** *(lore)* → `cross`

### `cross`

> I could not cross her floor. I have tried. The roots come up through the boards and they know me.
>
> I cut her son out of a chair like that one. She does not blame me. That is worse than if she did.

**Choices:**

- **I will take them.** *(quest)* → `take`

### `take`

> The lane behind the tannery, the last door before the culvert. Tell her they were clean. They are. I washed them myself.
>
> And if she asks you to sing the harvest song, do not. Not even the first line.

### `waiting`

> The lane behind the tannery. Last door before the culvert.
>
> If she asks you to sing, do not.

**Choices:**

- **I am going.**

### `boots_done`

> She has them. Good. I could not cross her floor.
>
> Take these; Bettany's, not mine. Mine are for cutting.

**Choices:**

- **There is the matter of your list.** *(quest)* → `list`
- **What happens on Hearthday?** *(lore)* → `hearthday`
- **Thank you, Rooke.**

### `hearthday`

> The Church will walk the Cantor down in white, and the Consortium will take the Root, and I will be here with my saws, waiting to see which of us the winter brings.
>
> I have no good answer for you. Only the list, and the boots, and the door I will not chalk.

**Choices:**

- **That is enough.**

### `sap_done`

> It is done, then. I find I do not want to know which way you took.
>
> Sit. Let me look at that shoulder before you go back into the dark.

**Choices:**

- **Thank you, Rooke.**

---

## Orla Hale

`orla` · Rooted · zone `oakhaven`

### `first`

> Come closer, I cannot turn. Are you here about Davin?
>
> Mind the roots on the floor. They are mine.

**Choices:**

- **I am sorry for your son.** *(lore)* → `sorry`
- **I have something of his.** *(quest)* → `boots`
- **How long have you been rooted?** *(lore)* → `rooted`

### `sorry`

> Everyone is sorry. It is a good thing to be. It does not get you up the stairs.
>
> He had big feet for a boy. He sang my harvest song at the Boar, and something with nobody inside it sang it back. All the lines. Even the fourth.

**Choices:**

- **I have something of his.** *(quest)* → `boots`
- **Rest easy, Orla.**

### `rooted`

> Since Rootday. Bettany hummed me through it, and the Grafters have not been told.
>
> I am a tree with a tongue. Shout at me if you like; I cannot leave.

**Choices:**

- **I have something of his.** *(quest)* → `boots`
- **I will leave you be.**

### `boots`

> His boots. He had big feet for a boy.
>
> Will you sing it? The harvest song, just the first line. I would like to hear it from a mouth that has somebody in it.
>
> ...No. No, you are right. Lyra promised she would sing me down proper, before the fire. That is enough. Thank you for the boots.

**Choices:**

- **I will sing it, if you want.** *(lore)* → `sing`
- **I will tell Rooke.** *(quest)* → `close`

### `sing`

> You would? ... Not here. Not with the street listening. Sing it at the Boar, on a Driftday, when there is somebody to hear it who has not been told to be quiet.
>
> That is what I would like. That is what he would have liked.

**Choices:**

- **I will sing it at the Boar.** *(quest)* → `close`
- **I will tell Rooke.** *(quest)* → `close`

### `close`

> Go on. Mind the roots on the way out.
>
> And if you see the Cantor before Hearthday, tell her I am still saying the words. Badly, and out of order, but saying them.

### `done`

> The boots are by the door. They are the only thing in this room that still fits.
>
> Mind the roots.

**Choices:**

- **Rest easy, Orla.**

---

## Bettany

`bettany` · Midwife & tonic-maker · zone `oakhaven`

### `first`

> Softly, love. What ails? I have tonic, I have honey for the throat, and I have shot, which I do not approve of and sell anyway.
>
> Tonic's five. Honey's four. Shot's three the three. Keep your voice down while you count.

**Choices:**

- **Show me what you have.** *(shop)* → `shop`
- **Tell me about the town.** *(lore)* → `town`
- **What do you know of the Rite?** *(lore)* → `rite`

### `shop`

> There. Take what you need, and if you are going past the Hedge, take a whistle. The Hush does not knock.

**Choices:**

- **Tonic, two.** *(shop)* → `shop`
- **Honey, one.** *(shop)* → `shop`
- **Glass shot, three.** *(shop)* → `shop`
- **A hush-whistle.** *(shop)* → `shop`
- **Nothing today.**

### `town`

> I have hummed forty-one births through a clay jar so the hounds would not hear the mother. Forty-one. I keep the count on the stall-post, under the cloth.
>
> They walked the Cantor past my stall this morning in white. I put a jar of honey in her hand. The proctor took it off her before the corner.

**Choices:**

- **Show me what you have.** *(shop)* → `shop`
- **I will see she eats.**

### `rite`

> They say it is a blessing. A blessing that wants a collar and a wire, and a Cantor with a good throat.
>
> I have heard a woman scream through a birth and I have heard a town sing under its breath. I know which one I would call a blessing.

**Choices:**

- **Show me what you have.** *(shop)* → `shop`
- **I will do what I can.**

---

## Factor Adela Vosk

`vosk` · Consortium of Bores · zone `oakhaven`

### `first`

> Pitch has a colour, through these lenses. Yours is an unremarkable brown. State your business.
>
> The Consortium pays this town's bread. Remember that before you speak.

**Choices:**

- **What is Stage Nine?** *(lore)* → `stage`
- **You are bleeding the Root dry.** *(lore)* → `accuse`
- **I have business with the Governor.**

### `stage`

> Stage Nine. Source: Cantor, local, one. Collar: standard. Wire: standard. It is a procedure, not a sacrifice.
>
> The Church likes the robes. We like the yield. The town likes bread. I have never understood why anyone finds this difficult.

**Choices:**

- **The Cantor is the fuse.** *(lore)* → `fuse`
- **What is the yield?** *(lore)* → `yield`

### `fuse`

> The margin calls it a source. You are reading it as a person. That is a category error, and a very expensive one.
>
> If the hold fails, the Root takes what is nearest. That is physics, not malice.

**Choices:**

- **You are lying to yourself.** *(lore)* → `accuse`
- **What is the yield?** *(lore)* → `yield`

### `yield`

> Enough glass to light the Reach for forty years, and a bore that does not have to be re-cut every decade. The alternative is a town that eats its seed corn and a Church that burns whoever is loudest.
>
> You may hate me. I am used to it. But do the arithmetic before you burn the only engine.

**Choices:**

- **I have heard enough.**

### `accuse`

> I am relieving a resource so that people can eat. You are comforting yourself with a story in which the hungry are innocent.
>
> The Root is not a god. It is a very large instrument, and it is out of tune, and we are the only ones with a wrench.

**Choices:**

- **What is Stage Nine?** *(lore)* → `stage`
- **I have heard enough.**

### `deal`

> You are the one who has been climbing around the quarry. Sit. I will be brief, because the Church is coming and I have a great deal to be brief about.
>
> The bore will fail on Hearthday, one way or another. If it fails badly, the town loses its light and its bread. If it fails *well* — if a hand at the wire keeps it from taking anyone — the Consortium can re-cut it in a year, and Oakhaven eats through the winter.
>
> I will pay you more than the Cantor can. And I will not pretend it is a kindness.

**Choices:**

- **What do you want me to do?** *(quest)* → `deal2`
- **You want me to let her sing.** *(quest)* → `deal2`
- **No. Not for any price.** *(lore)* → `refuse`

### `deal2`

> Nothing dramatic. When the coil is seated, do not run to her. Keep the Kaelen boy off the wire and let the Rite finish its four hours. I will have a surgeon and a stretcher at the casing. She will come out hoarse, not hollow.
>
> Two hundred sovereigns, and a Consortium writ that will keep you warm anywhere from here to Cinderhold. I am not asking you to be cruel. I am asking you to be an adult.

**Choices:**

- **I will take the writ.** *(quest)* → `accept`
- **I will decide at the casing.** *(lore)* → `later`
- **No. Not for any price.** *(lore)* → `refuse`

### `later`

> Of course. Take your time. It is the only thing anyone in this town has been allowed to take for free.
>
> When you decide, decide quickly. The dead hour is not a metaphor in this country.

### `accept`

> A pleasure. The writ is sealed. Do not lose it; the Consortium does not replace stationery.
>
> And traveler — if your conscience keeps you awake, remember that I paid you to keep a town fed, not to enjoy it.

### `refuse`

> Then we will both live with the arithmetic.
>
> Do not mistake my disappointment for surprise. I have met idealists before. They are generally thinner by spring.

---

## Governor Aldric Vance

`aldric` · Governor of Oakhaven · zone `oakhaven`

### `first`

> The seal of Queen Maelis bids you welcome. Her signature on the decrees is famously steady for a woman dead a hundred and forty years.
>
> Yes? Be brief. I have the Factor at one shoulder and the Church at the other.

**Choices:**

- **You sold the Root.** *(lore)* → `sold`
- **What happens to Oakhaven on Hearthday?** *(lore)* → `hearthday`
- **I have no business with you.**

### `sold`

> In the Cascade famine I had a town and no bread. The Consortium had bread and wanted a hole. I made the arithmetic. I have been making it ever since.
>
> My son thinks penance is a thing you do alone, in a hut, in the smoke. It is not. It is a thing you do in a room full of people who need feeding.

**Choices:**

- **And if the arithmetic is wrong?** *(lore)* → `wrong`
- **What happens on Hearthday?** *(lore)* → `hearthday`

### `wrong`

> Then I will have been wrong in good company. Every governor in the Reach has a hole under his town and a purse from someone.
>
> You are young enough to want a cleaner answer. I hope you keep it.

**Choices:**

- **What happens on Hearthday?** *(lore)* → `hearthday`
- **Goodbye, Governor.**

### `hearthday`

> The Church sings. The Consortium drinks. The town eats. And somewhere under the quarry a very old thing either sleeps or does not.
>
> If you are going down there, take a lamp. The dark in the Root-vault is not the ordinary kind.

**Choices:**

- **I will take a lamp.**

---

## Pim Carder

`pim` · Mill-hand · zone `oakhaven`

### `first`

> Shh. Mam says I'm not to talk to anybody about my hands.
>
> ...You're not a Grafter, are you?

**Choices:**

- **I am not a Grafter.** *(lore)* → `hands`
- **Why would I be a Grafter?** *(lore)* → `hands`

### `hands`

> They put a chalk mark on our door. Mam cried and then she stopped, and she hasn't been out since.
>
> Something whistled my whistle from the culvert. Only me and Lyra know my whistle. I didn't go. I nearly went.

**Choices:**

- **Do not go. Not for anything.** *(lore)* → `end`

### `end`

> I won't. ...Will you tell Lyra I kept it quiet? She said that's the whole trick. Keeping it quiet.

---

## Captain Vane

`vane` · The Drift-Kestrel · zone `oakhaven`

### `first`

> Every sailor dies, friend. The trick is to be somewhere else when it happens. Sit; I'm buying, because I'm frightened.
>
> Corsair, Rust Coast, retired from the sea on account of the sea. What'll you have?

**Choices:**

- **You are carrying stolen cores.** *(lore)* → `accuse`
- **What is in the crates?** *(lore)* → `crates`
- **Just a drink.** → `drink`

### `drink`

> Rust Coast rum, cut with something the Reach calls water. It is not water.
>
> You have the look of somebody about to tell me something I already know and have been drinking not to hear.

**Choices:**

- **The crates are talking.** *(quest)* → `heard`
- **What is in the crates?** *(lore)* → `crates`

### `crates`

> Twelve crates of replacement cores for the quarry garrison. I don't ask what's in them. I have been very carefully not asking for two years. It is a skill.
>
> I bought this ship with money I'd rather not discuss, from people I'd rather not name. She holds eighteen if nobody's fat.

**Choices:**

- **They say names.** *(quest)* → `heard`
- **And if I listen?** *(lore)* → `accuse`

### `accuse`

> Careful. I have a hold full of things I am not supposed to know about, and a crew who would rather I kept not knowing.
>
> If you want to make me hear something, make it something I can put down.

**Choices:**

- **The crates say children's names.** *(quest)* → `heard`
- **I have nothing to say to you.**

### `heard`

> ...Annet Sowerby. Six years old. She asked the Carder boy his name through the side of a crate.
>
> I know. I've known since the first run. One thousand three hundred and forty-two, if anyone's counting, and someone is. Right. Right. We are not delivering.

**Choices:**

- **Then help me. Tell the Cantor.** *(quest)* → `plan`
- **Get the ship ready.** *(quest)* → `plan`

### `plan`

> Children first, four to a line. I'll be at the mast. If this town comes apart on Hearthday — and towns do, I have seen it — the Kestrel lifts.
>
> Go and do your clever thing in the ground. When it goes wrong, run toward the ship, not away from the trees.

### `done`

> Crates are off. I put them in the Flume at the dead hour and watched them go down.
>
> I feel lighter. Also poorer. Mostly lighter.

**Choices:**

- **Keep the mast ready.**

---

## Sable

`sable` · Archivist of the Veil · zone `reach`

### `first`

> You are loud. Not in the throat — in the ledger. Something has been writing you down since you came through the Hedge.
>
> Sit, if you like. The lamp is the only thing here the Office cannot read.

**Choices:**

- **Who are you?** *(lore)* → `who`
- **What is that book?** *(lore)* → `book`
- **The proctors are looking for you.** *(quest)* → `proctors`

### `who`

> A scribe of the Veil, which should not be possible; the Veil was folded into the Catalogue years ago. I keep a copy-book of my own now. An ordinary one.
>
> I write down what I see before the Office can enter it as something else.

**Choices:**

- **What is that book?** *(lore)* → `book`
- **The proctors are looking for you.** *(quest)* → `proctors`

### `book`

> Names. The ones the crates say, the ones the Legion murmurs, the ones the Hedge has been practising. I have three hundred and six. I am missing one.
>
> A cracked core came out of the quarry last month. It said its own name three times and then stopped. The Office has it now. If you find a core like that, I would like to hear what it says.

**Choices:**

- **I will look for one.** *(quest)* → `core`
- **The proctors are looking for you.** *(quest)* → `proctors`

### `core`

> Then we have an understanding. Do not open it near a lamp. Names are shy.
>
> And traveler — the stones in the Grey Wethers answer a drover's call. I have the order from the old gate-stone. Knock them 3, 1, 5, 2, 4, and tell me what the flock sounds like. I have never heard it with someone else listening.

**Choices:**

- **I will do it.** *(quest)* → `wethers`

### `wethers`

> Good. The flock is west of the road, in the hollow where the grass lies flat. Count them from the drover's stone, not from the road.
>
> The order is cut on the gate-stone: three, one, five, two, four. Do not knock the tall one first; it is proud, and it will reset the rest.

### `proctors`

> They are always looking for me. It is the only steady employment in the Reach.
>
> If they ask at the gate, tell them you saw a woman with a ledger. They will go east and search the trees, and I will be west, in the hollow, listening to stones. Truth is a matter of coordinates.

**Choices:**

- **I will not tell them.** *(quest)* → `ally`
- **What do you want from me?** *(lore)* → `book`

### `ally`

> Then we are allies, which is a word I have not used since the Veil. You will find the Grey Wethers west of the road, in the hollow where the grass lies flat.
>
> Knock them three, one, five, two, four. Then come back and tell me what you heard. I will be here. I am always here.

### `again`

> The stones are west of the road, in the flat hollow. Three, one, five, two, four.
>
> If you have found a core, bring it. Names are shy, but they are not silent.

**Choices:**

- **Tell me about the Reach.** *(lore)* → `reach`
- **I will come back.**

### `reach`

> A province held together by a hedge, a song and a lie about a dead queen. The lie is the load-bearing one.
>
> You can hear it if you stand still on the common at dusk: the whole Reach humming under its breath, one note under the Pure Note, too quiet to punish.

**Choices:**

- **I will listen.**

### `stones_done`

> You heard it. The whole flock at once, like a drover counting sheep in a language with no numbers.
>
> Take this. It is a fork tuned to 528. I have no use for it; I only write things down. You are the one who has to go and make a sound.

**Choices:**

- **Thank you, Sable.** *(quest)*

---

## Tobiah Marsh

`tobiah` · Junior Engineer · zone `depot`

### `first`

> Night shift. Keep it under the pumps and the bells won't turn. Are you — are you with him? With Engineer Vance?
>
> Nobody comes down here who isn't on the roster. Which you aren't.

**Choices:**

- **I am here for the coil.** *(quest)* → `coil`
- **What is Stage Nine?** *(lore)* → `stage`

### `stage`

> I learned the Vance Sequence at fourteen. I asked its author to sign my copy. He did. Then he looked at it for a long time and told me to keep the charts somewhere the Factor would not look.
>
> I have been keeping them under the pump-house floor for a year. I think about them every shift.

**Choices:**

- **I need the coil.** *(quest)* → `coil`

### `coil`

> Take the charts. The coil is in Depot Three, past the pump-hall. The Legionnaire there murmurs about a blue jug. Don't listen to it long.
>
> And if you see him — tell him I kept the copy. Tell him I read the margin.

**Choices:**

- **I will tell him.** *(quest)* → `give`
- **What does the margin say?** *(lore)* → `margin`

### `margin`

> *On failure of the hold, slippage is to be absorbed by the source.*
>
> Source: Cantor, local, one. He wrote it in his own hand and then he signed my copy. I keep thinking about the order of those two facts.

**Choices:**

- **I will get the coil.** *(quest)* → `give`

### `give`

> Depot Three is through the pump-hall, west side. The Legionnaire walks when it hears boots.
>
> If you break the lock on the stores, the bell will know. Do it quickly.

### `again`

> The stores are west, past the pump-hall. If the bell has started, it is already awake.
>
> I will keep the pumps running. It is what I am good for.

**Choices:**

- **Thank you, Tobiah.**

---

## finale

`finale`

### `wake`

> The bore is silent. Green light leaks out of the casing and dies on the floor. Lyra comes down the shaft stairs with her collar still on, and Kaelen is at the wire with his glass arm shaking, and the whole Root-vault is holding its breath.
>
> *Choose. This is the one the Reach will remember.*

**Choices:**

- **Sing the fifth with Lyra. Break the bore and save them both.** *(quest)* → `save`
- **Keep Kaelen off the wire. Let Lyra finish the Rite.** *(quest)* → `rite`
- **Take Vosk's writ. Keep the engine, and the town fed.** *(quest)* → `consortium`
- **Say nothing. Let them choose.** *(quest)* → `silent`

### `save`

> You put your voice under hers. The fifth falls, and the bore takes the turn, and the bit snaps somewhere deep in the rock with a sound like a bell being unmade.
>
> Kaelen pulls his hand off the wire. Lyra keeps singing until there is nothing left to sing against, and then she is hoarse, and alive, and holding your sleeve like a woman on a pier.

### `rite`

> You hold Kaelen back. He fights you for a moment, and then he does not. The Rite finishes its four hours. The Root goes quiet in the way a patient goes quiet.
>
> Lyra comes off the wire hoarse and hollow-eyed. The Consortium's light burns in the Reach for another forty years. Oakhaven eats. You do not know what to do with your hands.

### `consortium`

> You show the writ. Kaelen looks at it, and then at you, and something in his face closes like a door.
>
> Lyra finishes the Rite. The Root is bled to the edge of sleep. In the spring the Consortium re-cuts the bore and the town eats, and the Cantor does not sing again, and the Reach is very quiet in a way that has nothing to do with the Hush.

### `silent`

> Lyra looks at you. Kaelen looks at you. The moment stretches, and then Lyra makes the choice with her own mouth, the way she has made every other one.
>
> She sings the fifth. The bore breaks. The Reach will say a traveler stood by and let a Cantor spend her voice. They will also say the town was still standing in the morning.

---

## Ambient barks and crowd lines

These lines are spoken by ambient people and named NPCs while walking, working or fighting; they are not part of the dialogue trees above.

### Lyra Ashgrove

- Keep low. The Hedge is listening.
- The dead hour is a door left open.
- Sing inside the Narrow, never above it.

### Old Harrow

- Gate's shut after dusk. Keep it low.
- I've kept a gate in this town eleven years.
- Don't answer the Hedge. Whatever it sounds like.

### Hetty Bram

- Beer's a copper. Rooms are a sovereign.
- We do not sing in here. Not since Davin.
- Wipe your boots or I'll wipe them for you.

### Anselm Rooke

- The sap-mark means past cutting.
- I hold the saws. Somebody has to.
- Keep your voice down in my surgery.

### Bettany

- Softly, love. What ails?
- Tonic's five. Honey's four. Shot's three the three.
- I have hummed half this town into the world.

### Factor Adela Vosk

- The Consortium pays this town's bread.
- Pitch has a colour, through these lenses.
- I have Legionnaires. You have a voice.

### Governor Aldric Vance

- The seal of Queen Maelis bids you welcome.
- I have the Factor at one shoulder and the Church at the other.
- Be brief.

### Orla Hale

- Mind the roots on the floor. They are mine.
- I am a tree with a tongue.
- I heard my son sing my harvest song.

### Pim Carder

- Mam says I'm not to talk about my hands.
- I'm not supposed to be out.
- Something whistled my whistle from the culvert.

### Captain Vane

- Every sailor dies, friend.
- I've been very carefully not asking for two years.
- Children first, four to a line.

### Kaelen Vance

- No sound carries over that bed. Say what you came to say.
- I don't build things anymore. I know how they break.
- The hounds let you past. You came quietly. Good.

### Sable

- Names are the only things the Office cannot copy true.
- A Hollow is a name with nowhere to go.
- You are carrying more than you think.

### Tobiah Marsh

- Night shift. Keep it under the pumps.
- The Legionnaire in Depot Three walks when it hears boots.
- I signed on to drill, not to whatever Stage Nine is.

### Hob the carter

- Cart's stuck again. Third time this week.
- They took the bells for bore-teeth, you know.
- Mind the puddle. It's deeper than it looks.

### Mags

- My fingernails grew a quarter-inch between dusk and dawn.
- Nobody remarks on anything lately.
- Keep your lamp lit, love.

### Nell Carder

- He has a cough. It is not a cough.
- The Grafters posted an inspection. I will not let them in.
- Not today. Please.

### Sexton Orrin

- The dead are buried with bound jaws.
- We have not rung a bell since the Synod took them.
- Ask me quietly. I am used to quiet.

### Parish watch

- North Gate is that way. Harrow has it.
- Keep the peace and there's no trouble.
- Nothing to see. Move along.

### Raft-hand

- The Flume runs sweeter every year. That's not good.
- Watch the pack on the common after dark.
- Sit at our fire if you're cold.

### Pilgrim

- The statues are not drowned. They are listening.
- Do not touch the water at the dead hour.
- The Spire still holds its note, they say.
