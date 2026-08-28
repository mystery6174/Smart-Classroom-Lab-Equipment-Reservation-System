package com.smartclassroom.reservation.model;

import jakarta.persistence.*;

@Entity
@Table(name = "resources")
public class Resource {
    public enum ResourceCategory {
        SPECIALIZED_LAB, PROJECTOR, WORKSTATION, VR_AR_KIT, SMARTBOARD
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ResourceCategory category;

    @Column(length = 1000)
    private String description;

    @Column(length = 500)
    private String specifications;

    @Column(nullable = false)
    private String location;

    private Integer capacity;
    private Boolean isMaintenance = false;
    private String iconName = "default";

    public Resource() {}

    public Resource(String name, ResourceCategory category, String description, String specifications, String location, Integer capacity, String iconName) {
        this.name = name;
        this.category = category;
        this.description = description;
        this.specifications = specifications;
        this.location = location;
        this.capacity = capacity;
        this.isMaintenance = false;
        this.iconName = iconName;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public ResourceCategory getCategory() { return category; }
    public void setCategory(ResourceCategory category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getSpecifications() { return specifications; }
    public void setSpecifications(String specifications) { this.specifications = specifications; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer capacity) { this.capacity = capacity; }
    public Boolean getIsMaintenance() { return isMaintenance; }
    public void setIsMaintenance(Boolean isMaintenance) { this.isMaintenance = isMaintenance; }
    public String getIconName() { return iconName; }
    public void setIconName(String iconName) { this.iconName = iconName; }
}
