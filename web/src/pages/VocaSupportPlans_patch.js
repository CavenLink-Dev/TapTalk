  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, full_name')
      .or('user_type.eq.participant,role.eq.participant')
      .then(({ data }) => {
        setParticipants(data || []);
        if (data?.length) setSelectedPart(data[0].id);
      });
  }, []);
