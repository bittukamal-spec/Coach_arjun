// Full account deletion — the one place it happens (Settings → Delete account,
// and the emailed link from /delete-account). CLAUDE.md §12.
const { sendDeletionEmail } = require('../email');

async function deleteUserAccount(prisma, userId, { sendEmail = sendDeletionEmail } = {}) {
  // Step 1: Read user data needed for post-deletion actions
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, razorpaySubscriptionId: true },
  });
  if (!user) return null;

  const { name, email, razorpaySubscriptionId } = user;
  const firstName = name ? name.split(' ')[0] : 'there';

  // Step 2: Cancel Razorpay subscription if one exists (never block deletion)
  if (razorpaySubscriptionId) {
    try {
      const Razorpay = require('razorpay');
      const rzp = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      });
      await rzp.subscriptions.cancel(razorpaySubscriptionId, { cancel_at_cycle_end: false });
    } catch (rzpErr) {
      console.error('Razorpay cancel failed during account deletion (continuing):', rzpErr?.message);
    }
  }

  // Step 3: Delete Messages first (Message.chatSessionId has no explicit onDelete cascade)
  await prisma.message.deleteMany({ where: { userId } });
  // Step 4: Delete ChatSessions
  await prisma.chatSession.deleteMany({ where: { userId } });
  // Step 5: Delete the User (cascades all remaining relations via onDelete: Cascade)
  await prisma.user.delete({ where: { id: userId } });

  // Step 6: Audit log (no personal data)
  console.log(JSON.stringify({
    event: 'account_deleted',
    timestamp: new Date().toISOString(),
    hadSubscription: !!razorpaySubscriptionId,
  }));

  // Step 7: Confirmation email (best-effort)
  try {
    await sendEmail(email, firstName);
  } catch (emailErr) {
    console.error('Deletion email failed (non-blocking):', emailErr?.message);
  }
  return { deletedAt: new Date().toISOString() };
}

module.exports = { deleteUserAccount };
