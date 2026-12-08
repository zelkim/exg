# Monitoa: post for a builders' group

Images: `post/slide-1.png` to `post/slide-6.png` (1080 × 1350, 4:5). Post them as one album, in order.
Replace `[link]` before posting.

## A. The no-pen story (recommended)

My team wanted to do a Christmas exchange gift. Simple enough: write everyone's name on a piece of paper, put them in a bowl, draw.

Except we're an engineering team. Nobody had a pen. Nobody had paper. We had laptops. 💻

And we were all too busy to go find either, so the exchange gift just... didn't happen for a while. lol

So I did the most engineer thing possible and built an app instead of borrowing a pen. 🎁

Meet Monitoa:
→ Invite your team by email. Magic link or Google, no passwords.
→ See who hasn't answered yet. Once everyone's in, tap Draw names and everyone gets an email. Nobody gets their own name, and not even the organizer knows who has who.
→ The gift waits for your tap, so you can turn your screen away from your seatmate first. Then it unwraps your person.
→ Wishlists pull real Shopee and Lazada listings, so your Santa knows exactly what to buy. If your person's list is empty, one tap emails them a reminder without saying who asked.
→ On party day, put the group on a TV and reveal every pair one at a time, with a countdown and a drumroll, while everyone follows along on their phones.

Builder notes, since I know you'll ask:
• Next.js 16 + Postgres + Prisma, self-hosted on Coolify with one compose file
• The draw uses Sattolo's algorithm (one big loop, so no self-draws), behind a row lock so a double tap on Draw names still draws once
• Shopee/Lazada search goes through the Brave Search API with site: filters, cached in Postgres for a day
• Party mode only sends the pairs revealed so far, so even the TV can't spoil the next one
• Honest limitation: listings can't see vouchers or flash sales, so prices are labelled as a guide
• 168 tests, which is more than the number of pens in our office

Link in the comments. If your team is also pen-less, it's yours. 👇

What's the most over-engineered thing you've built to avoid a 2-minute manual task?

## B. Short version

My engineering team wanted to do an exchange gift, but nobody in the office owned a pen to write the names. 😅

So instead of buying one, I built Monitoa: invite by email → tap Draw names → everyone unwraps their person → wishlists straight from Shopee and Lazada → reveal every pair together on a TV on party day.

Next.js + Postgres, self-hosted on Coolify. Link in the comments.

Would you have just bought the pen?

## C. Process angle (only if you want to talk about how it was built)

My engineering team wanted to do an exchange gift, but nobody had a pen to write the names. So I built the draw instead, with Claude Code running a small team of AI agents. 🎁

One lead agent planned it and wrote typed contracts first. Then three worked in parallel: backend (test-first), a UI designer, and an illustrator drawing the gift, the tags and 45 group icons. Nobody waited on anybody: screens used placeholders until the real art landed.

What came out:
→ Email invites, and the organizer draws names once everyone's in (with a reshuffle)
→ A gift-unwrapping reveal that waits for your tap
→ Wishlists from real Shopee and Lazada listings, plus an anonymous email nudge when someone's list is empty
→ A presentation mode for party day: the TV reveals each pair while phones follow along
→ Next.js 16, Postgres, Prisma, 168 tests, self-hosted on Coolify

Still no pen. Link in the comments. Builders who use agents: how do you split the work?

## Comment to post with the link

Try it here: [link]
Source code: https://github.com/zelkim/exg

## Posting tips

- Put the link in the first comment rather than the post. Many groups push link posts down.
- The first three lines are the hook: they're all most people see before "See more", so keep the no-pen setup up there.
- The closing question in A invites people to share their own over-engineering stories, which gets more replies than asking for feedback. Reply to every comment in the first hour.
