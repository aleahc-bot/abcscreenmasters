/* ABC Screen Masters site runtime.
   Renders the page templates (sc-if, sc-for, dc-import and {{ holes }}) and keeps them
   in sync with each component's state. No dependencies. */
(function () {
  'use strict';
  var COMPS = window.DC_COMPONENTS = window.DC_COMPONENTS || {};
  var BLOBS = window.DC_BLOB_FILES || {};

  window.DC_BLOB = function (id) { return BLOBS[id] || ''; };

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    this.state = Object.assign({}, this.state, p || {});
    App.update();
  };
  DCLogic.prototype.forceUpdate = function () { App.update(); };
  window.DCLogic = DCLogic;

  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;

  function lookup(expr, scope) {
    expr = expr.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (expr === 'undefined') return undefined;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    var q = expr.match(/^(['"])(.*)\1$/);
    if (q) return q[2];
    var parts = expr.split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }
  function val(raw, scope) {
    if (raw == null) return raw;
    var m = raw.match(WHOLE);
    return m ? lookup(m[1], scope) : raw;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, e) { var v = lookup(e, scope); return v == null ? '' : String(v); });
  }
  function camel(s) { return s.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); }

  function dispatch(e) { var h = this.__h && this.__h[e.type]; if (h) return h(e); }

  var TEXTY = { text: 1, email: 1, tel: 1, search: 1, url: 1, password: 1, number: 1, range: 1, date: 1 };
  function eventName(attr, el) {
    var n = attr.slice(2).toLowerCase();
    if (n === 'change') {
      var tag = el.localName;
      if (tag === 'textarea') return 'input';
      if (tag === 'input' && TEXTY[(el.getAttribute('type') || 'text').toLowerCase()]) return 'input';
    }
    return n;
  }

  function Inst(name, props) {
    var def = COMPS[name];
    if (!def) throw new Error('Missing component ' + name);
    this.name = name;
    this.def = def;
    if (!def.tpl) { def.tpl = document.createElement('template'); def.tpl.innerHTML = def.html; }
    this.logic = new def.Logic(props || {});
    if (!this.logic.props) this.logic.props = props || {};
    if (!this.logic.state) this.logic.state = {};
    this.children = [];
  }
  Inst.prototype.render = function (parent) {
    var vals = (this.logic.renderVals && this.logic.renderVals()) || {};
    this.k = 0;
    renderChildren(this.def.tpl.content.childNodes, vals, parent, this);
  };

  function renderChildren(nodes, scope, parent, inst) {
    for (var i = 0; i < nodes.length; i++) renderNode(nodes[i], scope, parent, inst);
  }

  function renderNode(n, scope, parent, inst) {
    if (n.nodeType === 3) { parent.appendChild(document.createTextNode(interp(n.nodeValue, scope))); return; }
    if (n.nodeType !== 1) return;
    var tag = n.localName;
    if (tag === 'helmet' || tag === 'script') return;
    if (tag === 'sc-if') { if (val(n.getAttribute('value'), scope)) renderChildren(n.childNodes, scope, parent, inst); return; }
    if (tag === 'sc-for') {
      var list = val(n.getAttribute('list'), scope) || [];
      var as = n.getAttribute('as') || 'item';
      for (var i = 0; i < list.length; i++) {
        var s = Object.create(scope); s[as] = list[i]; s.$index = i;
        renderChildren(n.childNodes, s, parent, inst);
      }
      return;
    }
    if (tag === 'dc-import') {
      var name = n.getAttribute('name');
      var props = {};
      for (var a = 0; a < n.attributes.length; a++) {
        var at = n.attributes[a];
        if (at.name === 'name' || at.name.indexOf('hint-') === 0) continue;
        props[camel(at.name)] = val(at.value, scope);
      }
      var key = inst.k++;
      var child = inst.children[key];
      if (!child || child.name !== name) { child = new Inst(name, props); inst.children[key] = child; }
      else child.logic.props = props;
      child.render(parent);
      return;
    }
    var html = !n.namespaceURI || n.namespaceURI === 'http://www.w3.org/1999/xhtml';
    var el = html ? document.createElement(tag) : document.createElementNS(n.namespaceURI, n.localName);
    var pendingVal, hasVal = false, pendingChk, hasChk = false;
    for (var j = 0; j < n.attributes.length; j++) {
      var attr = n.attributes[j];
      var an = attr.name, raw = attr.value;
      if (an.indexOf('hint-') === 0) continue;
      var whole = raw.match(WHOLE);
      if (an.length > 2 && an.slice(0, 2) === 'on' && whole) {
        var fn = lookup(whole[1], scope);
        if (typeof fn === 'function') {
          var ev = eventName(an, n);
          el.__h = el.__h || {};
          el.__h[ev] = fn;
          el.addEventListener(ev, dispatch);
        }
        continue;
      }
      var v = whole ? lookup(whole[1], scope) : (raw.indexOf('{{') >= 0 ? interp(raw, scope) : raw);
      if (an === 'value' && (tag === 'input' || tag === 'select' || tag === 'textarea')) { pendingVal = v == null ? '' : String(v); hasVal = true; if (tag !== 'input') continue; }
      if (an === 'checked') { pendingChk = !!v && v !== 'false'; hasChk = true; }
      if (v === false || v == null) continue;
      if (v === true) v = '';
      el.setAttribute(an, String(v));
    }
    renderChildren(n.childNodes, scope, el, inst);
    if (hasVal) { el.__val = pendingVal; el.value = pendingVal; }
    if (hasChk) { el.__chk = pendingChk; el.checked = pendingChk; }
    parent.appendChild(el);
  }

  function same(a, b) {
    return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.localName === b.localName && a.namespaceURI === b.namespaceURI));
  }
  function morph(a, b) {
    if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    var i, at;
    var olds = Array.prototype.slice.call(a.attributes);
    for (i = 0; i < olds.length; i++) {
      at = olds[i];
      if (!b.hasAttribute(at.name) && !(a.localName === 'details' && at.name === 'open')) a.removeAttribute(at.name);
    }
    for (i = 0; i < b.attributes.length; i++) {
      at = b.attributes[i];
      if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    }
    var bh = b.__h || {};
    a.__h = bh;
    for (var t in bh) a.addEventListener(t, dispatch);
    morphChildren(a, b);
    if ('__val' in b) { a.__val = b.__val; if (a.value !== b.__val) a.value = b.__val; }
    if ('__chk' in b) { a.__chk = b.__chk; a.checked = b.__chk; }
  }
  function morphChildren(a, b) {
    var an = Array.prototype.slice.call(a.childNodes);
    var bn = Array.prototype.slice.call(b.childNodes);
    for (var i = 0; i < bn.length; i++) {
      if (i < an.length) {
        if (same(an[i], bn[i])) morph(an[i], bn[i]);
        else a.replaceChild(bn[i], an[i]);
      } else a.appendChild(bn[i]);
    }
    for (var j = bn.length; j < an.length; j++) a.removeChild(an[j]);
  }

  var App = {
    root: null, el: null, busy: false, again: false,
    mount: function (name, el) {
      this.el = el;
      this.root = new Inst(name, {});
      var frag = document.createDocumentFragment();
      this.root.render(frag);
      el.appendChild(frag);
      this.ready();
    },
    update: function () {
      if (!this.root) return;
      if (this.busy) { this.again = true; return; }
      this.busy = true;
      try {
        do {
          this.again = false;
          var tmp = document.createElement('div');
          this.root.render(tmp);
          morphChildren(this.el, tmp);
        } while (this.again);
      } finally { this.busy = false; }
    },
    ready: function () {
      if (location.hash) {
        var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (t) t.scrollIntoView();
      }
    }
  };
  window.DC = App;
})();
