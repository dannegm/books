import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/auth-provider';
import { setUserSettingMutation, userSettingQuery } from '@/queries/app-settings';
import { settings } from '@/services/settings';
import { getByPath } from '@/helpers/objects';

export const useSettings = (path, defaultValue) => {
    const [value, setValue] = useState(() => settings.get(path, defaultValue));

    useEffect(() => {
        return settings.subscribe(next => {
            const resolved = path ? getByPath(next, path) : next;
            setValue(resolved !== undefined ? resolved : defaultValue);
        });
    }, [path, defaultValue]);

    const set = next => {
        const resolved = next instanceof Function ? next(value) : next;
        settings.set(path, resolved);
    };

    return [value, set];
};

// Per-user setting synced through `user_settings` (follows the account across devices), as opposed to
// useSettings, which is local to this browser. Returns [value, set, { isLoading }].
export const useUserSetting = (key, defaultValue = null) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const query = useQuery(userSettingQuery(user?.id, key));
    const mutation = useMutation(
        setUserSettingMutation({
            onSuccess: (_, variables) => queryClient.setQueryData(['user-setting', user?.id, key], variables.value),
        }),
    );

    const value = query.data ?? defaultValue;
    const set = next => mutation.mutate({ userId: user.id, key, value: next instanceof Function ? next(value) : next });
    return [value, set, { isLoading: query.isLoading }];
};
