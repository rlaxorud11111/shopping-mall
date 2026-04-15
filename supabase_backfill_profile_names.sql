-- 기존 auth.users 기준으로 profiles 이름 데이터 백필
-- 1) profiles의 이름 컬럼 후보(name/full_name/nickname) 중 실제 존재 컬럼을 자동 탐색
-- 2) 이름이 비어있는 프로필만 이름을 채움
-- 3) 이름이 전혀 없는 경우 이메일 아이디 앞부분으로 채움

DO $$
DECLARE
  target_name_column text;
BEGIN
  SELECT column_name
    INTO target_name_column
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'profiles'
    AND column_name IN ('name', 'full_name', 'nickname')
  ORDER BY CASE column_name
    WHEN 'name' THEN 1
    WHEN 'full_name' THEN 2
    WHEN 'nickname' THEN 3
    ELSE 99
  END
  LIMIT 1;

  IF target_name_column IS NULL THEN
    INSERT INTO public.profiles (id)
    SELECT u.id
    FROM auth.users u
    ON CONFLICT (id) DO NOTHING;

    RAISE NOTICE 'profiles 이름 컬럼이 없어 id만 동기화했습니다.';
    RETURN;
  END IF;

  EXECUTE format(
    $SQL$
      INSERT INTO public.profiles (id, %1$I)
      SELECT
        u.id,
        COALESCE(
          NULLIF(BTRIM(u.raw_user_meta_data->>'name'), ''),
          NULLIF(BTRIM(u.raw_user_meta_data->>'full_name'), ''),
          NULLIF(BTRIM(u.raw_user_meta_data->>'nickname'), ''),
          NULLIF(SPLIT_PART(COALESCE(u.email, ''), '@', 1), ''),
          '회원'
        )
      FROM auth.users u
      ON CONFLICT (id)
      DO UPDATE SET %1$I = EXCLUDED.%1$I
      WHERE COALESCE(NULLIF(BTRIM(public.profiles.%1$I), ''), '') = ''
    $SQL$,
    target_name_column
  );

  RAISE NOTICE 'profiles.% 이름 백필이 완료되었습니다.', target_name_column;
END
$$;
