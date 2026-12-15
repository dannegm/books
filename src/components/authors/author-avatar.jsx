import { Avatar, AvatarFallback, AvatarImage } from '@/ui/avatar';
import { useAuthorPicture } from '@/hooks/use-author-picture';
import { toAcronym } from '@/helpers/strings';
import { cn } from '@/helpers/utils';

export const AuthorAvatar = ({ name, className }) => {
    const picture = useAuthorPicture(name);
    return (
        <Avatar className={cn('size-12', className)}>
            {picture && <AvatarImage src={picture} />}
            <AvatarFallback className='bg-brand/15 font-noto text-sm font-medium text-brand'>{toAcronym(name)}</AvatarFallback>
        </Avatar>
    );
};
