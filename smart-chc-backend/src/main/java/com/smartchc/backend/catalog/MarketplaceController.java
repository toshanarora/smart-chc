package com.smartchc.backend.catalog;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;

@RestController
public class MarketplaceController {
    private final JdbcTemplate db;
    public MarketplaceController(JdbcTemplate db) { this.db=db; }
    @GetMapping("/api/categories") public List<Map<String,Object>> categories() { return db.queryForList("SELECT id,name,slug FROM equipment_categories WHERE active ORDER BY sort_order,name"); }
    @GetMapping("/api/admin/equipment/pending") @PreAuthorize("hasRole('ADMIN')") public PendingEquipmentPage pendingEquipment(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size) {
        if(page<0) throw new ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"page must be zero or greater");
        if(size<1||size>50) throw new ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"size must be between 1 and 50");
        long totalItems=Objects.requireNonNullElse(db.queryForObject("SELECT count(*) FROM equipment_listings WHERE status='PENDING_REVIEW'",Long.class),0L);
        long offset=(long)page*size;
        List<Map<String,Object>> items=db.queryForList("SELECT e.id,e.title,e.description,c.name AS category,e.rate_amount AS \"rateAmount\",e.rate_unit AS \"rateUnit\",e.currency,e.condition,e.status,e.brand,e.model,e.year,a.district AS location,(SELECT i.storage_key FROM equipment_images i WHERE i.equipment_id=e.id ORDER BY i.is_primary DESC,i.display_order LIMIT 1) AS \"primaryImageKey\",e.created_at AS \"createdAt\",p.display_name AS \"ownerDisplayName\" FROM equipment_listings e JOIN equipment_categories c ON c.id=e.category_id LEFT JOIN farmer_addresses a ON a.id=e.address_id LEFT JOIN farmer_profiles p ON p.user_id=e.owner_user_id WHERE e.status='PENDING_REVIEW' ORDER BY e.created_at DESC,e.id DESC LIMIT ? OFFSET ?",size,offset);
        long totalPages=totalItems/size+(totalItems%size==0?0:1);
        return new PendingEquipmentPage(items,page,size,totalItems,totalPages);
    }
    @GetMapping("/api/my-listings") public List<Map<String,Object>> myListings(Authentication auth) {
        UUID owner=userId(auth);
        return db.queryForList("SELECT e.id,e.title,e.description,c.name AS category,e.rate_amount AS \"rateAmount\",e.rate_unit AS \"rateUnit\",e.currency,e.condition,e.status,e.brand,e.model,e.year,a.district AS location,(SELECT i.storage_key FROM equipment_images i WHERE i.equipment_id=e.id ORDER BY i.is_primary DESC,i.display_order LIMIT 1) AS \"image\",e.created_at AS \"createdAt\" FROM equipment_listings e JOIN equipment_categories c ON c.id=e.category_id LEFT JOIN farmer_addresses a ON a.id=e.address_id WHERE e.owner_user_id=? ORDER BY e.created_at DESC",owner);
    }
    @GetMapping("/api/equipment") public List<Map<String,Object>> search(@RequestParam(required=false) UUID categoryId,@RequestParam(required=false) String district,@RequestParam(required=false) BigDecimal maxRate,@RequestParam(required=false) String q,@RequestParam(required=false) LocalDate startDate,@RequestParam(required=false) LocalDate endDate) {
        if((startDate==null)!=(endDate==null) || (startDate!=null&&endDate.isBefore(startDate))) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"Provide a valid startDate and endDate together");
        return db.queryForList("SELECT e.id,e.title,e.brand,e.model,e.condition,e.rate_amount AS rate,e.rate_unit,e.operator_available AS \"ownerOperated\",e.delivery_available AS \"deliveryAvailable\",c.name AS category,a.district,a.state, (SELECT storage_key FROM equipment_images i WHERE i.equipment_id=e.id ORDER BY i.is_primary DESC,i.display_order LIMIT 1) AS image FROM equipment_listings e JOIN equipment_categories c ON c.id=e.category_id LEFT JOIN farmer_addresses a ON a.id=e.address_id WHERE e.status='ACTIVE' AND (CAST(? AS uuid) IS NULL OR e.category_id=CAST(? AS uuid)) AND (CAST(? AS text) IS NULL OR lower(a.district)=lower(CAST(? AS text))) AND (CAST(? AS numeric) IS NULL OR e.rate_amount<=CAST(? AS numeric)) AND (CAST(? AS text) IS NULL OR e.title ILIKE '%'||CAST(? AS text)||'%' OR e.brand ILIKE '%'||CAST(? AS text)||'%' OR e.model ILIKE '%'||CAST(? AS text)||'%') AND (CAST(? AS date) IS NULL OR NOT EXISTS (SELECT 1 FROM equipment_blocked_periods bp WHERE bp.equipment_id=e.id AND bp.start_date<=CAST(? AS date) AND bp.end_date>=CAST(? AS date)) AND NOT EXISTS (SELECT 1 FROM rentals rr WHERE rr.equipment_id=e.id AND rr.status IN ('SCHEDULED','ACTIVE') AND rr.start_date<=CAST(? AS date) AND rr.planned_end_date>=CAST(? AS date))) ORDER BY e.created_at DESC LIMIT 100",categoryId,categoryId,district,district,maxRate,maxRate,q,q,q,q,startDate,endDate,startDate,endDate,startDate);
    }
    @GetMapping("/api/equipment/{id}") public EquipmentDetail detail(@PathVariable UUID id) {
        EquipmentDetail base=db.queryForObject("SELECT e.id,e.title,e.description,e.brand,e.model,e.year,e.condition,e.specifications::text AS specifications,e.rate_amount,e.rate_unit,e.currency,e.operator_available,e.delivery_available,c.name AS category,a.district,a.state FROM equipment_listings e JOIN equipment_categories c ON c.id=e.category_id LEFT JOIN farmer_addresses a ON a.id=e.address_id WHERE e.id=? AND e.status='ACTIVE'",
            (rs,n)->new EquipmentDetail(rs.getObject("id",UUID.class),rs.getString("title"),rs.getString("description"),rs.getString("brand"),rs.getString("model"),rs.getObject("year")==null?null:rs.getInt("year"),rs.getString("condition"),parseJson(rs.getString("specifications")),rs.getBigDecimal("rate_amount"),rs.getString("rate_unit"),rs.getString("currency"),rs.getBoolean("operator_available"),rs.getBoolean("delivery_available"),rs.getString("category"),rs.getString("district"),rs.getString("state"),List.of()),id);
        List<EquipmentImage> images=db.query("SELECT storage_key,alt_text,display_order,is_primary FROM equipment_images WHERE equipment_id=? ORDER BY is_primary DESC,display_order",(rs,n)->new EquipmentImage(rs.getString("storage_key"),rs.getString("alt_text"),rs.getShort("display_order"),rs.getBoolean("is_primary")),id);
        return new EquipmentDetail(base.id(),base.title(),base.description(),base.brand(),base.model(),base.year(),base.condition(),base.specifications(),base.rateAmount(),base.rateUnit(),base.currency(),base.operatorAvailable(),base.deliveryAvailable(),base.category(),base.district(),base.state(),images);
    }
    @PostMapping("/api/equipment") @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.CREATED) @org.springframework.transaction.annotation.Transactional public Map<String,Object> create(@Valid @RequestBody ListingRequest r,Authentication auth) {
        UUID owner=userId(auth); UUID id=UUID.randomUUID();
        requireActiveCategory(r.categoryId()); requireOwnedAddress(r.addressId(),owner);
        db.update("INSERT INTO equipment_listings(id,owner_user_id,category_id,address_id,title,description,brand,model,year,condition,specifications,rate_amount,operator_available,delivery_available,status) VALUES(?,?,?,?,?,?,?,?,?,?,?::jsonb,?,?,?,'PENDING_REVIEW')",id,owner,r.categoryId(),r.addressId(),r.title(),r.description(),r.brand(),r.model(),r.year(),r.condition(),asJson(r.specifications()),r.rateAmount(),Boolean.TRUE.equals(r.operatorAvailable()),Boolean.TRUE.equals(r.deliveryAvailable()));
        return db.queryForMap("SELECT * FROM equipment_listings WHERE id=?",id);
    }
    @PutMapping("/api/equipment/{id}") @org.springframework.transaction.annotation.Transactional public Map<String,Object> update(@PathVariable UUID id,@Valid @RequestBody ListingRequest r,Authentication auth) {
        UUID owner=userId(auth); Map<String,Object> current;
        try { current=db.queryForMap("SELECT * FROM equipment_listings WHERE id=? AND owner_user_id=? FOR UPDATE",id,owner); }
        catch(org.springframework.dao.EmptyResultDataAccessException e) { throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND,"Listing not found"); }
        requireActiveCategory(r.categoryId()); requireOwnedAddress(r.addressId(),owner);
        String status=(String)current.get("status");
        if(!List.of("DRAFT","ACTIVE","REJECTED","PAUSED").contains(status)) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Listing cannot be edited in its current state");
        boolean reviewRequired="REJECTED".equals(status)||("ACTIVE".equals(status)&&materialChange(current,r));
        String resultingStatus=reviewRequired?"PENDING_REVIEW":status;
        int n=db.update("UPDATE equipment_listings SET category_id=?,address_id=?,title=?,description=?,brand=?,model=?,year=?,condition=?,specifications=?::jsonb,rate_amount=?,operator_available=?,delivery_available=?,status=?,moderation_note=CASE WHEN ? THEN NULL ELSE moderation_note END,reviewed_by=CASE WHEN ? THEN NULL ELSE reviewed_by END,reviewed_at=CASE WHEN ? THEN NULL ELSE reviewed_at END,updated_at=now() WHERE id=? AND owner_user_id=?",r.categoryId(),r.addressId(),r.title(),r.description(),r.brand(),r.model(),r.year(),r.condition(),asJson(r.specifications()),r.rateAmount(),Boolean.TRUE.equals(r.operatorAvailable()),Boolean.TRUE.equals(r.deliveryAvailable()),resultingStatus,reviewRequired,reviewRequired,reviewRequired,id,owner);
        if(n==0) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND,"Listing not found or cannot be edited"); return db.queryForMap("SELECT * FROM equipment_listings WHERE id=?",id);
    }
    @PostMapping("/api/equipment/{id}/images") public Map<String,Object> addImage(@PathVariable UUID id,@Valid @RequestBody ImageRequest r,Authentication auth) {
        UUID user=userId(auth); if(db.queryForObject("SELECT count(*) FROM equipment_listings WHERE id=? AND owner_user_id=?",Integer.class,id,user)==0) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND);
        UUID image=UUID.randomUUID(); db.update("INSERT INTO equipment_images(id,equipment_id,storage_key,alt_text,display_order,is_primary) VALUES(?,?,?,?,?,?)",image,id,r.storageKey(),r.altText(),r.displayOrder(),r.primary()); return db.queryForMap("SELECT * FROM equipment_images WHERE id=?",image);
    }
    @PatchMapping("/api/admin/equipment/{id}/moderation") @PreAuthorize("hasRole('ADMIN')") @org.springframework.transaction.annotation.Transactional public Map<String,Object> moderate(@PathVariable UUID id,@Valid @RequestBody ModerationRequest r,Authentication auth) {
        Map<String,Object> before=db.queryForMap("SELECT status,moderation_note FROM equipment_listings WHERE id=?",id); String status=r.approved()?"ACTIVE":"REJECTED";
        db.update("UPDATE equipment_listings SET status=?,moderation_note=?,reviewed_by=?,reviewed_at=now(),updated_at=now() WHERE id=?",status,r.note(),userId(auth),id);
        audit(userId(auth),"LISTING_"+status,"equipment_listings",id,r.note(),before,Map.of("status",status,"note",r.note()==null?"":r.note())); return db.queryForMap("SELECT * FROM equipment_listings WHERE id=?",id);
    }
    private UUID userId(Authentication a) { return db.queryForObject("SELECT id FROM users WHERE email=?",UUID.class,a.getName()); }
    private void requireOwnedAddress(UUID addressId,UUID owner) { if(addressId!=null&&!db.queryForObject("SELECT EXISTS(SELECT 1 FROM farmer_addresses WHERE id=? AND user_id=?)",Boolean.class,addressId,owner)) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"The selected address does not belong to this account"); }
    private void requireActiveCategory(UUID categoryId) { if(!db.queryForObject("SELECT EXISTS(SELECT 1 FROM equipment_categories WHERE id=? AND active)",Boolean.class,categoryId)) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"Unknown or inactive equipment category"); }
    private boolean materialChange(Map<String,Object> old,ListingRequest next) {
        return !same(old.get("category_id"),next.categoryId())||!same(old.get("address_id"),next.addressId())||!same(old.get("title"),next.title())||!same(old.get("description"),next.description())||!same(old.get("brand"),next.brand())||!same(old.get("model"),next.model())||!same(old.get("year"),next.year())||!same(old.get("condition"),next.condition())||!sameJson(old.get("specifications"),next.specifications());
    }
    private boolean same(Object a,Object b) { return Objects.equals(a==null?null:a.toString(),b==null?null:b.toString()); }
    private boolean sameJson(Object old,Map<String,Object> next) { try { ObjectMapper m=new ObjectMapper(); return m.readTree(old==null?"{}":old.toString()).equals(m.readTree(asJson(next))); } catch(Exception e) { return false; } }
    private Map<String,Object> parseJson(String value) { try { return new ObjectMapper().readValue(value,new com.fasterxml.jackson.core.type.TypeReference<>(){}); } catch(Exception e) { return Map.of(); } }
    private void audit(UUID actor,String action,String type,UUID id,String reason,Object before,Object after) { db.update("INSERT INTO admin_audit_logs(actor_user_id,action,entity_type,entity_id,reason,before_data,after_data) VALUES(?,?,?,?,?,?::jsonb,?::jsonb)",actor,action,type,id,reason,asJson(before),asJson(after)); }
    private String asJson(Object value) { if(value==null)return "{}"; try{return new ObjectMapper().writeValueAsString(value);}catch(Exception e){throw new IllegalArgumentException("Invalid JSON fields",e);} }
    public record ListingRequest(@NotNull UUID categoryId,UUID addressId,@NotBlank @Size(max=160) String title,@Size(max=5000) String description,@Size(max=100) String brand,@Size(max=100) String model,@Min(1900) @Max(2200) Integer year,@NotBlank @Pattern(regexp="NEW|EXCELLENT|GOOD|FAIR") String condition,@NotNull @DecimalMin("0.01") BigDecimal rateAmount,Boolean operatorAvailable,Boolean deliveryAvailable,Map<String,Object> specifications) {}
    public record ImageRequest(@NotBlank String storageKey,String altText,@Min(0) short displayOrder,boolean primary) {}
    public record ModerationRequest(boolean approved,String note) {}
    public record PendingEquipmentPage(List<Map<String,Object>> items,int currentPage,int pageSize,long totalItems,long totalPages) {}
    public record EquipmentImage(String storageKey,String altText,short displayOrder,boolean primary) {}
    public record EquipmentDetail(UUID id,String title,String description,String brand,String model,Integer year,String condition,Map<String,Object> specifications,BigDecimal rateAmount,String rateUnit,String currency,boolean operatorAvailable,boolean deliveryAvailable,String category,String district,String state,List<EquipmentImage> images) {}
}
