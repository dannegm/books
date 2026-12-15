import { ThumbsDownIcon, ThumbsUpIcon } from '@phosphor-icons/react';
import { UserAvatar } from '@/ui/user-avatar';
import { cn } from '@/helpers/utils';

const MAX_VISIBLE = 3;

// Corner chip of the deck card: avatars of who liked / disliked (dislike: avatars then icon,
// like: icon then avatars, so both icons point toward the center of the card).
export const RatingAvatarStack = ({ ratings, tone, className }) => {
    if (!ratings?.length) return null;
    const visible = ratings.slice(0, MAX_VISIBLE);
    const extra = ratings.length - visible.length;
    const isLike = tone === 'like';
    const Icon = isLike ? ThumbsUpIcon : ThumbsDownIcon;

    const avatars = (
        <div className='flex -space-x-2'>
            {visible.map(rating => (
                <UserAvatar key={rating.id} user={rating.profiles} size='sm' className={cn('ring-2', isLike ? 'ring-emerald-500' : 'ring-rose-500')} />
            ))}
            {extra > 0 && <span className={cn('flex size-6 items-center justify-center rounded-full bg-background text-[0.65rem] font-medium ring-2', isLike ? 'ring-emerald-500' : 'ring-rose-500')}>+{extra}</span>}
        </div>
    );
    const icon = (
        <span className='flex size-6 shrink-0 items-center justify-center text-white [&>svg]:size-3.5'>
            <Icon weight='fill' />
        </span>
    );

    return (
        <div className={cn('flex items-center rounded-full p-1', isLike ? 'bg-emerald-500' : 'bg-rose-500', className)}>
            {isLike ? (
                <>
                    {icon}
                    {avatars}
                </>
            ) : (
                <>
                    {avatars}
                    {icon}
                </>
            )}
        </div>
    );
};
