import { Router } from 'express';
import { z } from 'zod';
import { User, AVATAR_VARIANTS, AVATAR_TINTS, AVATAR_PORTRAITS } from '../models/User.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireDb, optionalAuth } from '../middleware/auth.js';
import { notFound, badRequest } from '../lib/httpError.js';
import { ACHIEVEMENTS } from '../services/achievements.js';
import { Case } from '../models/Case.js';
import { detectiveStats } from '../services/detectiveStats.js';

const router = Router();
router.use(requireDb);

const updateSchema = z
  .object({
    displayName: z.string().trim().min(2, 'At least 2 characters').max(30, 'At most 30 characters').optional(),
    bio: z.string().trim().max(160, 'At most 160 characters').optional(),
    avatar: z.object({ variant: z.enum(AVATAR_VARIANTS), tint: z.enum(AVATAR_TINTS), portrait: z.enum([...AVATAR_PORTRAITS, 'none']).nullable().optional() }).optional(),
  })
  .strict();

router.patch('/me', requireAuth, validate(updateSchema), async (req, res) => {
  const user = await User.findById(req.auth.userId);
  if (!user) throw notFound('Account not found');
  user.set(req.body);
  await user.save();
  res.json({ ok: true, user: user.toJSON() });
});

router.get('/achievements/catalog', (_req, res) => res.json({ ok: true, achievements: ACHIEVEMENTS }));

/** a detective's record: public, like the rest of a profile (no case contents, no answers) */
router.get('/:username/record', async (req, res) => {
  const user = await User.findOne({ username: String(req.params.username).toLowerCase() }).select('_id').lean();
  if (!user) throw notFound('No detective by that name');
  const cases = await Case.find({ owner: user._id, status: { $ne: 'open' } })
    .sort({ 'accusation.at': -1 })
    .limit(300)
    .select('+locks title status difficulty daily accusation.score accusation.correct accusation.at unlocked createdAt')
    .lean();
  res.json({ ok: true, record: detectiveStats(cases) });
});

const MAX_FOLLOWING = 500;

/** follow / unfollow a detective; your friends board is you plus everyone you follow */
router.post('/:username/follow', requireAuth, async (req, res) => {
  const target = await User.findOne({ username: String(req.params.username).toLowerCase() }).select('_id').lean();
  if (!target) throw notFound('No detective by that name');
  if (String(target._id) === req.auth.userId) throw badRequest("You can't follow yourself.");
  const { modifiedCount } = await User.updateOne(
    { _id: req.auth.userId, [`following.${MAX_FOLLOWING - 1}`]: { $exists: false } },
    { $addToSet: { following: target._id } }
  );
  if (!modifiedCount && !(await User.exists({ _id: req.auth.userId, following: target._id }))) throw badRequest(`You can follow up to ${MAX_FOLLOWING} detectives.`);
  res.json({ ok: true, following: true });
});

router.delete('/:username/follow', requireAuth, async (req, res) => {
  const target = await User.findOne({ username: String(req.params.username).toLowerCase() }).select('_id').lean();
  if (!target) throw notFound('No detective by that name');
  await User.updateOne({ _id: req.auth.userId }, { $pull: { following: target._id } });
  res.json({ ok: true, following: false });
});

router.get('/:username', optionalAuth, async (req, res) => {
  const user = await User.findOne({ username: String(req.params.username).toLowerCase() });
  if (!user) throw notFound('No detective by that name');
  const [followers, followedByMe] = await Promise.all([
    User.countDocuments({ following: user._id }),
    req.auth ? User.exists({ _id: req.auth.userId, following: user._id }) : null,
  ]);
  res.json({ ok: true, user: { ...user.toPublic(), followers, followingCount: user.following?.length || 0, followedByMe: !!followedByMe } });
});

export default router;
