package com.smartclassroom.reservation.repository;

import com.smartclassroom.reservation.model.Resource;
import com.smartclassroom.reservation.model.Resource.ResourceCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ResourceRepository extends JpaRepository<Resource, Long> {
    List<Resource> findByCategory(ResourceCategory category);
    List<Resource> findByIsMaintenanceFalse();
    List<Resource> findByNameContainingIgnoreCaseOrLocationContainingIgnoreCase(String name, String location);
}
