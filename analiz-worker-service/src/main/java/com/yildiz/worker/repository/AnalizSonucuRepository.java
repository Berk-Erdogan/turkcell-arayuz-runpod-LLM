package com.yildiz.worker.repository;

import com.yildiz.worker.entity.AnalizSonucuEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnalizSonucuRepository extends JpaRepository<AnalizSonucuEntity, String> {

    List<AnalizSonucuEntity> findAllByOrderByOlusturmaZamaniDesc();
}
