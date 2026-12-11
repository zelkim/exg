# Monitoa follow-up: "someone invited 186 people"

A follow-up to the launch post (`caption.md`). Post it only **after share links are deployed**: the copy says they've shipped.

The numbers come from production on 11 Dec 2026, three days after launch. Don't name the organizer or their group anywhere. If you'd like to thank them, ask first and then tag them in a comment, not in the post.

Replace `[link]` before posting.

## A. Builders' group (follows launch post A)

Update on the Secret Santa app I built because my office had no pen. 🎁

Three days in: 33 people signed up, two groups have already drawn names, and most people opened their reveal within minutes of the draw.

Then someone organizing a big community group pasted 186 email addresses into the invite box. In four minutes. 😅

Monitoa sends one email per invite. So that one Secret Santa used up my whole daily email limit before lunch, and then some. The next day they hit resend on 128 of them.

The fun part: sign-in is magic link only. Same email quota. So for the rest of the day, nobody could log in. One very enthusiastic organizer locked out everyone else. lol

What I shipped:
→ Share links. When you make a group you now pick: share a link, or email up to 10 people. The link is one paste in your group chat. Anyone with it can join, and nobody needs an email.
→ Paste more than 10 emails and the app points you to the link instead.
→ Organizers can reset the link if it leaks, and remove someone before the draw.

Builder notes:
• The bug wasn't really volume. The real problem was that sign-in shared a quota with bulk mail. Lesson: never let your marketing-shaped emails starve your auth emails.
• The 30-per-request cap I already had did nothing: they just sent 7 batches. Caps per request are a speed bump, not a wall.
• Link joins send zero emails. The "ready to draw" email now only goes out on the join that actually makes the group ready, not once per joiner.
• 179 tests now. Still no pen.

Your app's first scaling problem is never the one you planned for. What was yours? 👇

## B. Short version

Launched my Secret Santa app 3 days ago. Someone pasted 186 emails into one group and used up my entire daily email limit in 4 minutes. Sign-in is by email, so nobody else could log in for the rest of the day. 😅

Fix: every group now has a share link. Paste it in your group chat, no email needed.

Link in the comments if your barkada or office still hasn't drawn names.

## D. Personal wall (friends and family)

update on Monitoa, the secret santa app 🎁

thank you to everyone who tried it!! 33 of you signed up in 3 days 🥹

also someone invited 186 people to one group and broke my emails for a whole day lol. sorry if you couldn't sign in 🙏

so now there's a new thing:
🔗 every group has a share link now. just drop it in your group chat and everyone can join, no need to type all their emails (or email up to 10 people if you prefer)
✋ you can remove someone from the group before you draw names
🔄 if the link gets shared somewhere it shouldn't, reset it and the old one stops working

still free, still no download. make your group here 👇
[link]

## E. LinkedIn

Three days after launching a side project, one user took down sign-in for everyone else. Here's what I learned. 🎁

Last week I launched Monitoa, a Secret Santa app I built because my office didn't have a pen to write names on. 33 people signed up in the first three days.

Then one organizer pasted 186 email addresses into a single group, in batches, in about four minutes. Every invite is an email, so that one group went through my whole daily email allowance. And because sign-in uses magic links, the same limit covered login emails. For the rest of the day, nobody could sign in.

Three lessons:

1. Keep sign-in emails on a separate path from bulk email. Make sure a bulk send can't use up the quota your login emails need.
2. A cap on each request is not a real limit. I had a cap of 30 per request. They sent seven requests.
3. Sometimes the fix is a different feature, not a stricter rule. The organizer didn't need 186 emails. They needed one link to post in their community's group chat.

So that's what shipped: when you set up a group, you choose to share one link or email up to 10 people. The link is the default. Paste more than 10 emails and the app points you to the link. Organizers can reset the link and remove people before the draw.

What surprised you most about your product's first real users?

#BuildInPublic #SideProject #WebDevelopment #ProductDesign #LessonsLearned

## Comment to post with the link

Try it here: [link]
New: make a group, then tap "Copy link" and drop it in your group chat.

## Posting tips

- Post it as a reply to (or quote of) the launch post, so people who saw the first one get the "part 2".
- The hook is the 186. Keep it in the first two lines of every version.
- Include a screenshot of the "Share a link / Email up to 10" choice and the "Inviting more than 10?" note. Take both after the feature is deployed.
- Stay kind to the organizer. They did exactly what the app let them do. The joke is on the app, not on them.
